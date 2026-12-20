import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import type { Express } from 'express';
// Explicitly select hermetic test store for unit testing
process.env.USE_MEMORY_STORE = 'true';
import { createApp } from '../../../server.js';
import {
  getAllProducts,
  getProductById,
  RazorpayPaymentProvider,
  dbStore,
} from '../services/payments/index.js';
import { ProductDocumentSchema, MemoryDatabaseStore, setDatabaseStore } from '../services/dbStore.js';

// Ensure test adapter is actively configured for hermetic test execution
const testStore = new MemoryDatabaseStore();
setDatabaseStore(testStore);

describe('Payment Catalog and Product Configuration from Firestore', () => {
  beforeEach(async () => {
    await dbStore.seedInitialProducts();
  });

  it('reads introductory deep audit product (₹399) from Firestore', async () => {
    const product = await getProductById('intro_deep_audit');
    expect(product).toBeDefined();
    expect(product.pricePaise).toBe(39900);
    expect(product.currency).toBe('INR');
    expect(product.billingType).toBe('one_time');
  });

  it('reads agency pro monthly subscription (₹799/mo) from Firestore', async () => {
    const product = await getProductById('agency_pro_monthly');
    expect(product).toBeDefined();
    expect(product.pricePaise).toBe(79900);
    expect(product.currency).toBe('INR');
    expect(product.billingType).toBe('recurring');
    expect(product.interval).toBe('month');
    expect(product.providerPlanId).toBe('plan_agency_pro_monthly');
  });

  it('returns all active products in the database', async () => {
    const products = await getAllProducts();
    expect(products.length).toBeGreaterThanOrEqual(2);
    expect(products.some((p) => p.id === 'intro_deep_audit')).toBe(true);
    expect(products.some((p) => p.id === 'agency_pro_monthly')).toBe(true);
  });

  it('strictly rejects inactive products', async () => {
    await dbStore.saveProduct({
      id: 'inactive_promo_plan',
      name: 'Old Promo',
      description: 'Expired deal',
      pricePaise: 19900,
      priceFormatted: '₹199',
      currency: 'INR',
      billingType: 'one_time',
      active: false, // Inactive
      features: [],
    });

    await expect(getProductById('inactive_promo_plan')).rejects.toThrow(/inactive/i);
  });

  it('rejects malformed product with negative or zero price', () => {
    const invalidResult = ProductDocumentSchema.safeParse({
      id: 'free_cheat',
      name: 'Invalid Price',
      description: 'Malicious payload',
      pricePaise: -100, // Negative price
      priceFormatted: '₹-1',
      currency: 'INR',
      billingType: 'one_time',
      active: true,
      features: [],
    });

    expect(invalidResult.success).toBe(false);
  });

  it('rejects unsupported currency (only INR permitted)', () => {
    const invalidCurrency = ProductDocumentSchema.safeParse({
      id: 'usd_plan',
      name: 'USD Product',
      description: 'Foreign currency',
      pricePaise: 1000,
      priceFormatted: '$10',
      currency: 'USD', // Forbidden currency
      billingType: 'one_time',
      active: true,
      features: [],
    });

    expect(invalidCurrency.success).toBe(false);
  });
});

describe('Razorpay Provider Logic & Subscriptions', () => {
  beforeEach(async () => {
    await dbStore.seedInitialProducts();
  });

  it('creates a one-time order using authoritative Firestore price', async () => {
    const provider = new RazorpayPaymentProvider();
    const order = await provider.createOrder({
      productId: 'intro_deep_audit',
      customerEmail: 'agency@example.com',
      targetUrl: 'https://example.com',
      userId: 'test_user_1',
    });

    expect(order.orderId).toBeDefined();
    expect(order.amount).toBe(39900);
    expect(order.currency).toBe('INR');
    expect(order.provider).toBe('razorpay');
    expect(order.productId).toBe('intro_deep_audit');
    expect(order.type).toBe('order');
  });

  it('creates genuine recurring subscription for monthly plans', async () => {
    const provider = new RazorpayPaymentProvider();
    const sub = await provider.createOrder({
      productId: 'agency_pro_monthly',
      customerEmail: 'subscriber@agency.com',
      userId: 'test_subscriber_1',
    });

    expect(sub.orderId).toBeDefined();
    expect(sub.subscriptionId).toBeDefined();
    expect(sub.amount).toBe(79900);
    expect(sub.type).toBe('subscription');
  });

  it('verifies valid HMAC-SHA256 signature against secret key', async () => {
    const testSecret = 'secret_test_key_12345';
    const prevSecret = process.env.RAZORPAY_KEY_SECRET;
    process.env.RAZORPAY_KEY_SECRET = testSecret;

    const provider = new RazorpayPaymentProvider();
    const orderId = 'order_test_98765';
    const paymentId = 'pay_test_12345';
    const validSignature = crypto
      .createHmac('sha256', testSecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const result = await provider.verifyPayment({
      orderId,
      paymentId,
      signature: validSignature,
    });

    expect(result.verified).toBe(true);

    // Tampered signature
    const tampered = await provider.verifyPayment({
      orderId,
      paymentId,
      signature: 'deadbeef_tampered_sig',
    });

    expect(tampered.verified).toBe(false);

    if (prevSecret !== undefined) {
      process.env.RAZORPAY_KEY_SECRET = prevSecret;
    } else {
      delete process.env.RAZORPAY_KEY_SECRET;
    }
  });
});

describe('Payment API Endpoints with Authentication & Firestore Records', () => {
  let app: Express;
  const user1Token = 'Bearer test-token-user1-alice';
  const user2Token = 'Bearer test-token-user2-bob';

  beforeAll(async () => {
    app = await createApp();
    await dbStore.seedInitialProducts();
  });

  it('GET /api/payments/products returns catalog from Firestore', async () => {
    const res = await request(app).get('/api/payments/products');
    expect(res.status).toBe(200);
    expect(res.body.currency).toBe('INR');
    expect(res.body.provider).toBe('razorpay');
    expect(Array.isArray(res.body.products)).toBe(true);
    expect(res.body.products.length).toBeGreaterThanOrEqual(2);
  });

  it('POST /api/payments/create-order rejects unauthenticated requests with 401', async () => {
    const res = await request(app)
      .post('/api/payments/create-order')
      .send({ productId: 'intro_deep_audit' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('POST /api/payments/create-order creates Firestore record with derived user UID', async () => {
    const res = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', user1Token)
      .send({
        productId: 'intro_deep_audit',
        customerEmail: 'alice@agency.com',
        targetUrl: 'https://mysite.com',
      });

    expect(res.status).toBe(200);
    expect(res.body.orderId).toBeDefined();
    expect(res.body.amount).toBe(39900);

    // Verify record in Firestore
    const saved = await dbStore.getOrder(res.body.orderId);
    expect(saved).toBeDefined();
    expect(saved?.userId).toBe('user1'); // Derived from token, not body
    expect(saved?.amount).toBe(39900);
    expect(saved?.status).toBe('created');
  });

  it('prevents user from claiming or verifying an order owned by someone else (Forged UID guard)', async () => {
    // 1. User 1 creates an order
    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', user1Token)
      .send({ productId: 'intro_deep_audit', customerEmail: 'alice@agency.com' });

    const orderId = orderRes.body.orderId;

    // 2. User 2 tries to verify User 1's order
    const hijackRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', user2Token)
      .send({
        orderId,
        paymentId: 'pay_hijack_123',
        signature: `dev_sig_${orderId}`,
      });

    expect(hijackRes.status).toBe(403);
    expect(hijackRes.body.code).toBe('FORBIDDEN');
  });

  it('POST /api/payments/verify fulfills order, records payment, and grants entitlement', async () => {
    // 1. Create order
    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', user1Token)
      .send({ productId: 'intro_deep_audit', customerEmail: 'alice@agency.com' });

    const orderId = orderRes.body.orderId;
    const paymentId = `pay_verified_${Date.now()}`;

    // 2. Verify payment
    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', user1Token)
      .send({
        orderId,
        paymentId,
        signature: `dev_sig_${orderId}`,
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.verified).toBe(true);

    // 3. Verify Firestore order is marked paid
    const updatedOrder = await dbStore.getOrder(orderId);
    expect(updatedOrder?.status).toBe('paid');
    expect(updatedOrder?.providerPaymentId).toBe(paymentId);

    // 4. Verify transaction in payments collection
    const paymentDoc = await dbStore.getPayment(paymentId);
    expect(paymentDoc?.status).toBe('captured');
    expect(paymentDoc?.userId).toBe('user1');

    // 5. Verify entitlement granted
    const ent = await dbStore.getEntitlement('user1');
    expect(ent?.activePlans).toContain('intro_deep_audit');

    // 6. Test duplicate prevention: re-submitting does not re-process
    const duplicateRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', user1Token)
      .send({
        orderId,
        paymentId,
        signature: `dev_sig_${orderId}`,
      });

    expect(duplicateRes.status).toBe(200);
    expect(duplicateRes.body.message).toContain('previously verified');
  });

  it('GET /api/payments/entitlement returns active features for authenticated customer', async () => {
    const res = await request(app)
      .get('/api/payments/entitlement')
      .set('Authorization', user1Token);

    expect(res.status).toBe(200);
    expect(res.body.entitlement).toBeDefined();
    expect(res.body.entitlement.userId).toBe('user1');
  });
});

describe('Webhook Processing, Idempotency & Lifecycle Events', () => {
  let app: Express;

  beforeAll(async () => {
    app = await createApp();
    await dbStore.seedInitialProducts();
  });

  it('processes payment.captured webhook and ignores duplicate deliveries idempotently', async () => {
    const eventId = `evt_webhook_idemp_${Date.now()}`;
    const payload = {
      event_id: eventId,
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: `pay_webhook_${Date.now()}`,
            amount: 39900,
            currency: 'INR',
            order_id: 'order_test_none',
          },
        },
      },
    };

    // First delivery
    const res1 = await request(app).post('/api/payments/webhook').send(payload);
    expect(res1.status).toBe(200);
    expect(res1.body.status).toBe('ok');

    // Duplicate delivery
    const res2 = await request(app).post('/api/payments/webhook').send(payload);
    expect(res2.status).toBe(200);
    expect(res2.body.status).toBe('duplicate_ignored');
  });

  it('handles subscription lifecycle: activates, halts, and cancels entitlement', async () => {
    const subId = `sub_lifecycle_${Date.now()}`;
    const userId = 'sub_user_42';

    // 1. Subscription Activated event
    const activatePayload = {
      event_id: `evt_act_${Date.now()}`,
      event: 'subscription.activated',
      payload: {
        subscription: {
          entity: {
            id: subId,
            current_start: Math.floor(Date.now() / 1000),
            current_end: Math.floor(Date.now() / 1000) + 30 * 86400,
            notes: { userId, productId: 'agency_pro_monthly' },
          },
        },
      },
    };

    await request(app).post('/api/payments/webhook').send(activatePayload);

    // Verify subscription active in Firestore
    const subDoc = await dbStore.getSubscription(subId);
    expect(subDoc?.status).toBe('active');
    expect(subDoc?.userId).toBe(userId);

    const userEnt = await dbStore.getEntitlement(userId);
    expect(userEnt?.tier).toBe('agency_pro');
    expect(userEnt?.features.whiteLabelReports).toBe(true);

    // 2. Subscription Halted event (Payment failed)
    const haltPayload = {
      event_id: `evt_halt_${Date.now()}`,
      event: 'subscription.halted',
      payload: { subscription: { entity: { id: subId } } },
    };
    await request(app).post('/api/payments/webhook').send(haltPayload);

    const haltedSub = await dbStore.getSubscription(subId);
    expect(haltedSub?.status).toBe('halted');

    // 3. Subscription Cancelled event
    const cancelPayload = {
      event_id: `evt_cancel_${Date.now()}`,
      event: 'subscription.cancelled',
      payload: { subscription: { entity: { id: subId } } },
    };
    await request(app).post('/api/payments/webhook').send(cancelPayload);

    const cancelledSub = await dbStore.getSubscription(subId);
    expect(cancelledSub?.status).toBe('cancelled');

    // Verify entitlement revoked
    const revokedEnt = await dbStore.getEntitlement(userId);
    expect(revokedEnt?.tier).toBe('free');
    expect(revokedEnt?.activePlans).not.toContain('agency_pro_monthly');
  });

  it('rejects webhooks with invalid signatures when secret is configured', async () => {
    const testSecret = 'whsec_test_secret_999';
    const prevSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    process.env.RAZORPAY_WEBHOOK_SECRET = testSecret;

    const res = await request(app)
      .post('/api/payments/webhook')
      .set('x-razorpay-signature', 'forged_fake_signature')
      .send({ event: 'payment.captured', event_id: 'evt_fake_sig' });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Invalid webhook signature');

    if (prevSecret !== undefined) {
      process.env.RAZORPAY_WEBHOOK_SECRET = prevSecret;
    } else {
      delete process.env.RAZORPAY_WEBHOOK_SECRET;
    }
  });
});
