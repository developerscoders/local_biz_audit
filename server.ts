import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { runAudit } from './server/src/services/auditEngine.js';
import { getSampleAuditReport } from './server/src/services/sampleReport.js';
import {
  paymentProvider,
  getAllProducts,
  getProductById,
  seedProductCatalog,
  dbStore,
} from './server/src/services/payments/index.js';
import {
  requireFirebaseAuth,
  AuthenticatedRequest,
} from './server/src/middleware/auth.js';
import { runFirestoreHealthCheck } from './server/src/services/firestoreHealth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

export async function createApp() {
  const app = express();

  // 1. Security Headers
  app.use(
    helmet({
      contentSecurityPolicy: false, // Allows Vite dev scripts & font loads
      crossOriginEmbedderPolicy: false,
    })
  );

  // 2. Body Parser with strict payload limit and exact rawBody capture for webhook signature verification
  app.use(
    express.json({
      limit: '100kb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );

  // Seed product catalog into Firestore on startup (creates only missing products, preserves existing)
  try {
    const seedResult = await seedProductCatalog();
    if (seedResult && typeof seedResult === 'object' && 'created' in seedResult) {
      const { created, preserved } = seedResult as { created: string[]; preserved: string[] };
      console.log(`[Firestore] Initial product catalog check: created [${created.join(', ') || 'none'}], preserved [${preserved.join(', ') || 'none'}]`);
    }
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error('[Firestore] Notice: Product catalog seeding check on startup encountered:', errMsg);
  }

  // 3. Rate limiting for audit requests (25 requests per 15 mins per IP)
  const auditLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Rate limit exceeded. To prevent abuse, audits are capped at 25 requests per 15 minutes.',
      code: 'RATE_LIMITED',
    },
  });

  // 4. API Routes
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'LocalBiz Audit Engine',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/version', (_req: Request, res: Response) => {
    res.json({
      name: 'LocalBiz Audit',
      version: '1.0.0',
      node: process.version,
      environment: process.env.NODE_ENV || 'development',
    });
  });

  app.get('/api/sample-report', (_req: Request, res: Response) => {
    res.json(getSampleAuditReport());
  });

  // --- Payment API Routes (Firestore-backed Razorpay Integration) ---

  // 1. Get Active Products from Firestore
  app.get('/api/payments/products', async (_req: Request, res: Response) => {
    try {
      const products = await getAllProducts();
      const keyId = (paymentProvider as any).getKeyId
        ? (paymentProvider as any).getKeyId()
        : process.env.RAZORPAY_KEY_ID || '';

      return res.json({
        provider: paymentProvider.name,
        keyId,
        currency: 'INR',
        products,
      });
    } catch (err: unknown) {
      console.error('Error fetching products from Firestore:', err);
      const message = err instanceof Error ? err.message : 'Failed to retrieve products from database';
      return res.status(500).json({
        error: message,
        code: 'CATALOG_ERROR',
      });
    }
  });

  const createOrderSchema = z.object({
    productId: z.string().min(1, 'Product ID is required'),
    customerEmail: z.string().email('A valid email address is required').optional(),
    customerName: z.string().optional(),
    targetUrl: z.string().optional(),
    notes: z.string().max(500).optional(),
  });

  // 2. Create Order / Subscription (Requires valid Firebase ID Token)
  app.post(
    '/api/payments/create-order',
    requireFirebaseAuth,
    async (req: Request, res: Response) => {
      try {
        const parsed = createOrderSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error: parsed.error.issues[0]?.message || 'Invalid order parameters',
            code: 'INVALID_INPUT',
          });
        }

        // Authoritatively derive customer identity from verified Firebase ID token
        const authUser = (req as AuthenticatedRequest).user!;
        const customerEmail = parsed.data.customerEmail || authUser.email || 'customer@example.com';
        const customerName = parsed.data.customerName || authUser.name;

        // Create order via provider using authoritative Firestore product amounts
        const orderResult = await paymentProvider.createOrder({
          productId: parsed.data.productId,
          customerEmail,
          customerName,
          targetUrl: parsed.data.targetUrl,
          notes: parsed.data.notes,
          userId: authUser.uid,
        });

        // Save order record in Firestore
        await dbStore.saveOrder({
          orderId: orderResult.orderId,
          userId: authUser.uid,
          productId: orderResult.productId,
          productName: orderResult.productName,
          amount: orderResult.amount,
          currency: orderResult.currency as 'INR',
          provider: 'razorpay',
          providerOrderId: orderResult.orderId,
          providerSubscriptionId: orderResult.subscriptionId,
          status: 'created',
          customerEmail,
          targetUrl: parsed.data.targetUrl || '',
          notes: parsed.data.notes || '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });

        return res.json(orderResult);
      } catch (err: unknown) {
        console.error('Create payment order error:', err);
        const message = err instanceof Error ? err.message : 'Failed to create payment order';
        return res.status(500).json({
          error: message,
          code: 'PAYMENT_ORDER_FAILED',
        });
      }
    }
  );

  const verifyPaymentSchema = z.object({
    orderId: z.string().min(1, 'Order ID is required'),
    paymentId: z.string().min(1, 'Payment ID is required'),
    signature: z.string().min(1, 'Payment signature is required'),
    subscriptionId: z.string().optional(),
  });

  // 3. Verify Payment & Grant Entitlements (Requires valid Firebase ID Token)
  app.post(
    '/api/payments/verify',
    requireFirebaseAuth,
    async (req: Request, res: Response) => {
      try {
        const parsed = verifyPaymentSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error: parsed.error.issues[0]?.message || 'Invalid verification payload',
            code: 'INVALID_INPUT',
          });
        }

        const authUser = (req as AuthenticatedRequest).user!;
        const { orderId, paymentId, signature, subscriptionId } = parsed.data;

        // Validate order exists in Firestore
        const order = await dbStore.getOrder(orderId);
        if (!order) {
          return res.status(404).json({
            error: 'Order record not found in database',
            code: 'ORDER_NOT_FOUND',
          });
        }

        // Validate ownership: customer cannot verify or claim someone else's order
        if (order.userId !== authUser.uid) {
          return res.status(403).json({
            error: 'Forbidden: You do not own this order',
            code: 'FORBIDDEN',
          });
        }

        // Prevent duplicate processing if order is already paid
        if (order.status === 'paid') {
          return res.json({
            success: true,
            verified: true,
            orderId: order.orderId,
            paymentId: order.providerPaymentId || paymentId,
            subscriptionId: order.providerSubscriptionId,
            verifiedAt: order.paidAt || order.updatedAt,
            message: 'Order was previously verified and fulfilled',
          });
        }

        // Cryptographically verify signature
        const result = await paymentProvider.verifyPayment({
          orderId,
          paymentId,
          signature,
          subscriptionId: subscriptionId || order.providerSubscriptionId,
        });

        if (!result.verified) {
          return res.status(400).json({
            error: result.message || 'Payment signature could not be verified',
            code: 'PAYMENT_VERIFICATION_FAILED',
            ...result,
          });
        }

        const now = new Date().toISOString();
        const subId = subscriptionId || order.providerSubscriptionId;

        // Atomically fulfill order, record payment, update subscription, and grant entitlement on Cloud Firestore
        // If Firestore write fails, the entire transaction fails and error is surfaced (never falsely confirms)
        await dbStore.fulfillPaymentAtomic({
          order,
          paymentId,
          subscriptionId: subId,
          now,
        });

        return res.json({
          success: true,
          verified: true,
          orderId: order.orderId,
          paymentId,
          subscriptionId: subId,
          verifiedAt: now,
          message: 'Payment verified and entitlement granted successfully',
        });
      } catch (err: unknown) {
        console.error('Payment verification error:', err);
        return res.status(500).json({
          error: err instanceof Error ? err.message : 'Internal error during payment verification',
          code: 'VERIFICATION_ERROR',
        });
      }
    }
  );

  // 4. Retrieve Active Customer Entitlements
  app.get(
    '/api/payments/entitlement',
    requireFirebaseAuth,
    async (req: Request, res: Response) => {
      try {
        const authUser = (req as AuthenticatedRequest).user!;
        const entitlement = await dbStore.getEntitlement(authUser.uid);
        return res.json({
          entitlement: entitlement || {
            userId: authUser.uid,
            tier: 'free',
            activePlans: [],
            features: { deepAudits: false, whiteLabelReports: false, batchScans: false },
          },
        });
      } catch (err: unknown) {
        return res.status(500).json({
          error: err instanceof Error ? err.message : 'Failed to fetch customer entitlement',
        });
      }
    }
  );

  // 5. Razorpay Webhook Handler (Raw Body Signature Verification & Idempotency)
  app.post('/api/payments/webhook', async (req: Request, res: Response) => {
    try {
      const rawBody = (req as any).rawBody || JSON.stringify(req.body);
      const signature = (req.headers['x-razorpay-signature'] as string) || '';

      if (paymentProvider.verifyWebhookSignature) {
        const isValid = paymentProvider.verifyWebhookSignature(rawBody, signature);
        if (!isValid) {
          return res.status(400).json({ error: 'Invalid webhook signature' });
        }
      }

      const event = req.body.event as string;
      const payload = req.body.payload || {};
      const eventId =
        req.body.event_id ||
        (payload.payment?.entity?.id
          ? `${event}_${payload.payment.entity.id}`
          : `${event}_${Date.now()}`);

      // Idempotency check: ignore duplicate deliveries
      if (await dbStore.hasProcessedWebhookEvent(eventId)) {
        return res.json({ status: 'duplicate_ignored', eventId });
      }

      await dbStore.recordWebhookEvent(eventId, event);

      // Handle event types safely without downgrading verified states
      if (event === 'payment.captured' || event === 'order.paid') {
        const paymentEntity = payload.payment?.entity || {};
        const providerOrderId = paymentEntity.order_id || payload.order?.entity?.id;

        if (providerOrderId) {
          const order = await dbStore.findOrderByProviderId(providerOrderId);
          if (order) {
            const now = new Date().toISOString();
            if (order.status !== 'paid') {
              order.status = 'paid';
              order.providerPaymentId = paymentEntity.id || order.providerPaymentId;
              order.paidAt = now;
              order.updatedAt = now;
              await dbStore.saveOrder(order);
            }

            if (paymentEntity.id) {
              await dbStore.savePayment({
                paymentId: paymentEntity.id,
                orderId: order.orderId,
                userId: order.userId,
                productId: order.productId,
                amount: paymentEntity.amount || order.amount,
                currency: order.currency,
                provider: 'razorpay',
                status: 'captured',
                verifiedAt: now,
              });
            }

            await dbStore.grantEntitlement(order.userId, order.productId);
          }
        }
      } else if (
        event === 'subscription.authenticated' ||
        event === 'subscription.activated' ||
        event === 'subscription.charged'
      ) {
        const subEntity = payload.subscription?.entity || {};
        const subId = subEntity.id;

        if (subId) {
          const order = await dbStore.findOrderByProviderId(subId);
          const now = new Date().toISOString();
          const userId = order?.userId || subEntity.notes?.userId;
          const productId = order?.productId || subEntity.notes?.productId || 'agency_pro_monthly';

          if (userId) {
            await dbStore.saveSubscription({
              subscriptionId: subId,
              userId,
              productId,
              provider: 'razorpay',
              status: 'active',
              currentPeriodStart: subEntity.current_start
                ? new Date(subEntity.current_start * 1000).toISOString()
                : now,
              currentPeriodEnd: subEntity.current_end
                ? new Date(subEntity.current_end * 1000).toISOString()
                : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
              createdAt: now,
              updatedAt: now,
            });

            await dbStore.grantEntitlement(userId, productId);
          }
        }
      } else if (event === 'subscription.halted' || event === 'payment.failed') {
        const subEntity = payload.subscription?.entity || {};
        const subId = subEntity.id;
        if (subId) {
          const existingSub = await dbStore.getSubscription(subId);
          if (existingSub) {
            existingSub.status = 'halted';
            existingSub.updatedAt = new Date().toISOString();
            await dbStore.saveSubscription(existingSub);
          }
        }
      } else if (event === 'subscription.cancelled' || event === 'subscription.expired') {
        const subEntity = payload.subscription?.entity || {};
        const subId = subEntity.id;
        if (subId) {
          const existingSub = await dbStore.getSubscription(subId);
          if (existingSub) {
            existingSub.status = event === 'subscription.cancelled' ? 'cancelled' : 'expired';
            existingSub.updatedAt = new Date().toISOString();
            await dbStore.saveSubscription(existingSub);
            await dbStore.revokeEntitlement(existingSub.userId, existingSub.productId);
          }
        }
      }

      return res.json({ status: 'ok', event, eventId });
    } catch (err: unknown) {
      console.error('Webhook processing error:', err);
      return res.status(500).json({ error: 'Webhook processing failed' });
    }
  });

  // Request validation schema
  const auditRequestSchema = z.object({
    url: z.string().trim().min(3, 'URL must be at least 3 characters').max(2048, 'URL exceeds max length'),
    includePerformance: z.boolean().optional().default(true),
    includeLinks: z.boolean().optional().default(true),
  });

  app.post('/api/audit', auditLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = auditRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid request body',
          code: 'INVALID_URL',
        });
      }

      const report = await runAudit(parsed.data);
      return res.json(report);
    } catch (err: unknown) {
      const anyErr = err as any;
      const code = anyErr?.code || 'AUDIT_FAILED';
      const message = anyErr instanceof Error ? anyErr.message : 'Audit could not be completed';

      if (code === 'URL_BLOCKED') {
        return res.status(403).json({
          error: 'Security policy blocked scan: Target resolves to an internal, reserved, or private network.',
          code: 'URL_BLOCKED',
        });
      }

      if (code === 'INVALID_URL') {
        return res.status(400).json({
          error: message,
          code: 'INVALID_URL',
        });
      }

      if (code === 'DNS_FAILED') {
        return res.status(404).json({
          error: 'Could not resolve domain name. Please check the spelling of the URL.',
          code: 'DNS_FAILED',
        });
      }

      // Safe generic error response (no stack trace leak)
      return res.status(500).json({
        error: message.startsWith('SSRF')
          ? 'Security policy blocked access to the requested target.'
          : message,
        code: 'AUDIT_FAILED',
      });
    }
  });

  // 6. Cloud Firestore Health Check Endpoint
  app.get('/api/health/firestore', async (_req: Request, res: Response) => {
    try {
      const report = await runFirestoreHealthCheck();
      if (report.status === 'healthy') {
        return res.status(200).json(report);
      } else {
        return res.status(503).json(report);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({
        status: 'unhealthy',
        error: msg,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // 5. Frontend mounting (skipped during unit testing)
  if (!isTest) {
    if (!isProduction) {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.resolve(__dirname, 'dist');
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  // Generic Express error boundary
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err instanceof Error ? err.message : err);
    res.status(500).json({
      error: 'An internal server error occurred while processing the request.',
      code: 'INTERNAL_ERROR',
    });
  });

  return app;
}

const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);

// Start server when run directly
if (!isTest) {
  createApp().then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`LocalBiz Audit server listening on http://0.0.0.0:${PORT}`);
    });
  }).catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
