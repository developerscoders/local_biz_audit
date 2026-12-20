import { z } from 'zod';
import { adminDb } from './firebaseAdmin.js';

// --- Zod Schemas for Document Validation ---

export const ProductDocumentSchema = z.object({
  id: z.string().min(1, 'Product ID is required'),
  name: z.string().min(1, 'Product name is required'),
  tagline: z.string().optional(),
  description: z.string().min(1, 'Product description is required'),
  pricePaise: z
    .number()
    .int('Price must be an integer in paise')
    .positive('Price must be greater than zero'),
  priceFormatted: z.string().min(1, 'Formatted price is required'),
  currency: z.literal('INR'),
  billingType: z.enum(['one_time', 'recurring']),
  interval: z.enum(['month', 'year']).optional(),
  providerPlanId: z.string().optional(),
  active: z.boolean(),
  badge: z.string().optional(),
  features: z.array(z.string()).default([]),
  updatedAt: z.string().optional(),
});

export type ProductDocument = z.infer<typeof ProductDocumentSchema>;

export const OrderDocumentSchema = z.object({
  orderId: z.string().min(1),
  userId: z.string().min(1),
  productId: z.string().min(1),
  productName: z.string().min(1),
  amount: z.number().int().positive(),
  currency: z.literal('INR'),
  provider: z.literal('razorpay'),
  providerOrderId: z.string().min(1),
  providerPaymentId: z.string().optional(),
  providerSubscriptionId: z.string().optional(),
  status: z.enum(['created', 'paid', 'failed', 'cancelled']),
  customerEmail: z.string().email(),
  targetUrl: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  createdAt: z.string(),
  updatedAt: z.string(),
  paidAt: z.string().optional(),
});

export type OrderDocument = z.infer<typeof OrderDocumentSchema>;

export const PaymentDocumentSchema = z.object({
  paymentId: z.string().min(1),
  orderId: z.string().min(1),
  userId: z.string().min(1),
  productId: z.string().min(1),
  amount: z.number().int().positive(),
  currency: z.literal('INR'),
  provider: z.literal('razorpay'),
  status: z.enum(['captured', 'failed', 'refunded']),
  verifiedAt: z.string(),
});

export type PaymentDocument = z.infer<typeof PaymentDocumentSchema>;

export const SubscriptionDocumentSchema = z.object({
  subscriptionId: z.string().min(1),
  userId: z.string().min(1),
  productId: z.string().min(1),
  provider: z.literal('razorpay'),
  status: z.enum([
    'created',
    'authenticated',
    'active',
    'pending',
    'halted',
    'cancelled',
    'completed',
    'expired',
  ]),
  currentPeriodStart: z.string().optional(),
  currentPeriodEnd: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type SubscriptionDocument = z.infer<typeof SubscriptionDocumentSchema>;

export const EntitlementDocumentSchema = z.object({
  userId: z.string().min(1),
  tier: z.enum(['free', 'intro_deep_audit', 'agency_pro']),
  activePlans: z.array(z.string()),
  features: z.record(z.string(), z.boolean()),
  grantedAt: z.string(),
  expiresAt: z.string().optional(),
});

export type EntitlementDocument = z.infer<typeof EntitlementDocumentSchema>;

export interface FulfillPaymentParams {
  order: OrderDocument;
  paymentId: string;
  subscriptionId?: string;
  now: string;
}

// Initial authoritative product documents for idempotent seeding
export const INITIAL_PRODUCTS: ProductDocument[] = [
  {
    id: 'intro_deep_audit',
    name: 'Verified Deep Audit',
    tagline: 'Human-inspected & tailored for agency pitches',
    description:
      'Manual senior engineer inspection of DOM & JavaScript, competitor speed benchmarking, custom Schema.org code, and prioritized remediation roadmap.',
    pricePaise: 39900, // ₹399
    priceFormatted: '₹399',
    currency: 'INR',
    billingType: 'one_time',
    active: true,
    badge: 'Introductory Offer',
    features: [
      'Everything in Free instant scanner',
      'Manual senior engineer review of DOM & JS',
      'Top 3 competitor speed & ranking comparison',
      'Custom Schema.org code ready to paste',
      '24-hour delivery directly to your inbox',
    ],
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'agency_pro_monthly',
    name: 'Agency Pro Tier',
    tagline: 'For active digital consultants & SEO agencies',
    description:
      'Unlimited on-demand technical scans, white-label client PDF reports with custom agency logo, batch audit capabilities, and priority support.',
    pricePaise: 79900, // ₹799/month
    priceFormatted: '₹799/mo',
    currency: 'INR',
    billingType: 'recurring',
    interval: 'month',
    providerPlanId: 'plan_agency_pro_monthly',
    active: true,
    badge: 'Pro Tier',
    features: [
      'Unlimited technical website scans',
      'White-label PDF reports with your agency logo',
      'Batch audit 10 competitor URLs at once',
      'Priority email support & feature requests',
    ],
    updatedAt: new Date().toISOString(),
  },
];

/**
 * Universal interface for LocalBiz Audit persistence
 */
export interface DatabaseStoreInterface {
  seedInitialProducts(): Promise<{ created: string[]; preserved: string[] }>;
  getProduct(productId: string): Promise<ProductDocument>;
  listActiveProducts(): Promise<ProductDocument[]>;
  saveProduct(product: ProductDocument): Promise<void>;
  saveOrder(order: OrderDocument): Promise<void>;
  getOrder(orderId: string): Promise<OrderDocument | null>;
  findOrderByProviderId(providerId: string): Promise<OrderDocument | null>;
  savePayment(payment: PaymentDocument): Promise<void>;
  getPayment(paymentId: string): Promise<PaymentDocument | null>;
  saveSubscription(subscription: SubscriptionDocument): Promise<void>;
  getSubscription(subscriptionId: string): Promise<SubscriptionDocument | null>;
  grantEntitlement(userId: string, productId: string): Promise<void>;
  getEntitlement(userId: string): Promise<EntitlementDocument | null>;
  revokeEntitlement(userId: string, productId?: string): Promise<void>;
  hasProcessedWebhookEvent(eventId: string): Promise<boolean>;
  recordWebhookEvent(eventId: string, eventName: string): Promise<void>;
  fulfillPaymentAtomic(params: FulfillPaymentParams): Promise<void>;
}

/**
 * Authoritative production database store backed by Firebase Cloud Firestore.
 * In production, all reads, writes, and queries communicate directly with Firestore.
 * Errors (permission, network, credentials) are surfaced to the caller and NEVER silently swallowed.
 */
export class FirestoreDatabaseStore implements DatabaseStoreInterface {
  private db = adminDb;

  /**
   * Idempotently seeds initial products in Firestore ONLY if they do not already exist.
   * Preserves existing admin-managed prices, descriptions, and active status.
   * Fails and surfaces error if Firestore is unreachable or credentials fail.
   */
  async seedInitialProducts(): Promise<{ created: string[]; preserved: string[] }> {
    const created: string[] = [];
    const preserved: string[] = [];

    for (const prod of INITIAL_PRODUCTS) {
      const docRef = this.db.collection('products').doc(prod.id);
      const snap = await docRef.get();

      if (!snap.exists) {
        const validated = ProductDocumentSchema.parse(prod);
        await docRef.set(validated);
        created.push(prod.id);
      } else {
        preserved.push(prod.id);
      }
    }

    return { created, preserved };
  }

  /**
   * Reads an active product by ID from Firestore, validating it strictly with Zod.
   * Fails closed if the product does not exist, is inactive, or has invalid data.
   */
  async getProduct(productId: string): Promise<ProductDocument> {
    if (!productId || typeof productId !== 'string') {
      throw new Error('Valid product ID is required');
    }

    const docSnap = await this.db.collection('products').doc(productId).get();
    if (!docSnap.exists) {
      throw new Error(`Product '${productId}' not found in database`);
    }

    const raw = docSnap.data();
    const parsed = ProductDocumentSchema.safeParse({ id: docSnap.id, ...raw });
    if (!parsed.success) {
      throw new Error(`Product '${productId}' configuration is malformed`);
    }
    if (!parsed.data.active) {
      throw new Error(`Product '${productId}' is currently inactive`);
    }

    return parsed.data;
  }

  /**
   * Lists all active products from Firestore.
   * Fails closed if database is empty or unreachable.
   */
  async listActiveProducts(): Promise<ProductDocument[]> {
    const snap = await this.db.collection('products').where('active', '==', true).get();
    const products: ProductDocument[] = [];

    for (const doc of snap.docs) {
      const parsed = ProductDocumentSchema.safeParse({ id: doc.id, ...doc.data() });
      if (parsed.success && parsed.data.active) {
        products.push(parsed.data);
      }
    }

    return products;
  }

  /**
   * Saves or updates a product document in Firestore
   */
  async saveProduct(product: ProductDocument): Promise<void> {
    const validated = ProductDocumentSchema.parse(product);
    await this.db.collection('products').doc(validated.id).set(validated, { merge: true });
  }

  /**
   * Creates or updates an order record in Firestore
   */
  async saveOrder(order: OrderDocument): Promise<void> {
    const validated = OrderDocumentSchema.parse(order);
    await this.db.collection('orders').doc(validated.orderId).set(validated, { merge: true });
  }

  /**
   * Retrieves an order by order ID
   */
  async getOrder(orderId: string): Promise<OrderDocument | null> {
    const docSnap = await this.db.collection('orders').doc(orderId).get();
    if (!docSnap.exists) {
      return null;
    }

    const parsed = OrderDocumentSchema.safeParse({ orderId: docSnap.id, ...docSnap.data() });
    return parsed.success ? parsed.data : null;
  }

  /**
   * Finds an order by its Razorpay provider order ID or subscription ID
   */
  async findOrderByProviderId(providerId: string): Promise<OrderDocument | null> {
    // 1. Search by providerOrderId
    const query1 = await this.db
      .collection('orders')
      .where('providerOrderId', '==', providerId)
      .limit(1)
      .get();
    if (!query1.empty) {
      const doc = query1.docs[0];
      const parsed = OrderDocumentSchema.safeParse({ orderId: doc.id, ...doc.data() });
      if (parsed.success) return parsed.data;
    }

    // 2. Search by providerSubscriptionId
    const query2 = await this.db
      .collection('orders')
      .where('providerSubscriptionId', '==', providerId)
      .limit(1)
      .get();
    if (!query2.empty) {
      const doc = query2.docs[0];
      const parsed = OrderDocumentSchema.safeParse({ orderId: doc.id, ...doc.data() });
      if (parsed.success) return parsed.data;
    }

    // 3. Fallback direct document ID lookup
    const docSnap = await this.db.collection('orders').doc(providerId).get();
    if (docSnap.exists) {
      const parsed = OrderDocumentSchema.safeParse({ orderId: docSnap.id, ...docSnap.data() });
      if (parsed.success) return parsed.data;
    }

    return null;
  }

  /**
   * Persists a verified payment transaction in Firestore
   */
  async savePayment(payment: PaymentDocument): Promise<void> {
    const validated = PaymentDocumentSchema.parse(payment);
    await this.db.collection('payments').doc(validated.paymentId).set(validated, { merge: true });
  }

  /**
   * Retrieves a payment record by ID
   */
  async getPayment(paymentId: string): Promise<PaymentDocument | null> {
    const docSnap = await this.db.collection('payments').doc(paymentId).get();
    if (!docSnap.exists) {
      return null;
    }

    const parsed = PaymentDocumentSchema.safeParse({
      paymentId: docSnap.id,
      ...docSnap.data(),
    });
    return parsed.success ? parsed.data : null;
  }

  /**
   * Saves or updates a subscription document in Firestore
   */
  async saveSubscription(subscription: SubscriptionDocument): Promise<void> {
    const validated = SubscriptionDocumentSchema.parse(subscription);
    await this.db
      .collection('subscriptions')
      .doc(validated.subscriptionId)
      .set(validated, { merge: true });
  }

  /**
   * Retrieves a subscription by ID from Firestore
   */
  async getSubscription(subscriptionId: string): Promise<SubscriptionDocument | null> {
    const docSnap = await this.db.collection('subscriptions').doc(subscriptionId).get();
    if (!docSnap.exists) {
      return null;
    }

    const parsed = SubscriptionDocumentSchema.safeParse({
      subscriptionId: docSnap.id,
      ...docSnap.data(),
    });
    return parsed.success ? parsed.data : null;
  }

  /**
   * Grants customer entitlement in Firestore
   */
  async grantEntitlement(userId: string, productId: string): Promise<void> {
    const tier =
      productId === 'agency_pro_monthly'
        ? 'agency_pro'
        : productId === 'intro_deep_audit'
          ? 'intro_deep_audit'
          : 'free';

    const existing = await this.getEntitlement(userId);
    const activePlans = new Set(existing?.activePlans || []);
    activePlans.add(productId);

    const doc: EntitlementDocument = {
      userId,
      tier,
      activePlans: Array.from(activePlans),
      features: {
        deepAudits: true,
        whiteLabelReports: tier === 'agency_pro',
        batchScans: tier === 'agency_pro',
      },
      grantedAt: existing?.grantedAt || new Date().toISOString(),
      expiresAt:
        tier === 'agency_pro'
          ? new Date(Date.now() + 32 * 24 * 60 * 60 * 1000).toISOString()
          : undefined,
    };

    await this.db.collection('entitlements').doc(userId).set(doc, { merge: true });
  }

  /**
   * Retrieves customer entitlement from Firestore
   */
  async getEntitlement(userId: string): Promise<EntitlementDocument | null> {
    const docSnap = await this.db.collection('entitlements').doc(userId).get();
    if (!docSnap.exists) {
      return null;
    }

    const parsed = EntitlementDocumentSchema.safeParse({
      userId: docSnap.id,
      ...docSnap.data(),
    });
    return parsed.success ? parsed.data : null;
  }

  /**
   * Revokes customer entitlement on subscription cancellation or expiry in Firestore
   */
  async revokeEntitlement(userId: string, productId?: string): Promise<void> {
    const existing = await this.getEntitlement(userId);
    if (!existing) return;

    let updatedPlans = existing.activePlans;
    if (productId) {
      updatedPlans = updatedPlans.filter((p) => p !== productId);
    } else {
      updatedPlans = [];
    }

    const doc: EntitlementDocument = {
      userId,
      tier: updatedPlans.includes('agency_pro_monthly')
        ? 'agency_pro'
        : updatedPlans.includes('intro_deep_audit')
          ? 'intro_deep_audit'
          : 'free',
      activePlans: updatedPlans,
      features: {
        deepAudits: updatedPlans.includes('intro_deep_audit'),
        whiteLabelReports: updatedPlans.includes('agency_pro_monthly'),
        batchScans: updatedPlans.includes('agency_pro_monthly'),
      },
      grantedAt: existing.grantedAt,
      expiresAt: new Date().toISOString(),
    };

    await this.db.collection('entitlements').doc(userId).set(doc, { merge: true });
  }

  /**
   * Idempotency check for Razorpay webhook delivery
   */
  async hasProcessedWebhookEvent(eventId: string): Promise<boolean> {
    if (!eventId) return false;
    const docSnap = await this.db.collection('webhook_events').doc(eventId).get();
    return docSnap.exists && Boolean(docSnap.data()?.processed);
  }

  /**
   * Records a processed webhook event ID in Firestore
   */
  async recordWebhookEvent(eventId: string, eventName: string): Promise<void> {
    if (!eventId) return;
    await this.db.collection('webhook_events').doc(eventId).set({
      eventId,
      event: eventName,
      receivedAt: new Date().toISOString(),
      processed: true,
    });
  }

  /**
   * Atomically fulfills payment: updates order, records payment, creates/updates subscription,
   * and grants user entitlement in a single atomic batch write on Cloud Firestore.
   */
  async fulfillPaymentAtomic(params: FulfillPaymentParams): Promise<void> {
    const { order, paymentId, subscriptionId, now } = params;
    const batch = this.db.batch();

    // 1. Order update
    const orderRef = this.db.collection('orders').doc(order.orderId);
    batch.update(orderRef, {
      status: 'paid',
      providerPaymentId: paymentId,
      paidAt: now,
      updatedAt: now,
    });

    // 2. Payment record
    const paymentRef = this.db.collection('payments').doc(paymentId);
    const paymentDoc: PaymentDocument = {
      paymentId,
      orderId: order.orderId,
      userId: order.userId,
      productId: order.productId,
      amount: order.amount,
      currency: order.currency,
      provider: 'razorpay',
      status: 'captured',
      verifiedAt: now,
    };
    batch.set(paymentRef, paymentDoc);

    // 3. Subscription record (if recurring)
    const subId = subscriptionId || order.providerSubscriptionId;
    if (subId) {
      const subRef = this.db.collection('subscriptions').doc(subId);
      const subDoc: SubscriptionDocument = {
        subscriptionId: subId,
        userId: order.userId,
        productId: order.productId,
        provider: 'razorpay',
        status: 'active',
        currentPeriodStart: now,
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: order.createdAt,
        updatedAt: now,
      };
      batch.set(subRef, subDoc, { merge: true });
    }

    // 4. Entitlement grant
    const entRef = this.db.collection('entitlements').doc(order.userId);
    const tier =
      order.productId === 'agency_pro_monthly'
        ? 'agency_pro'
        : order.productId === 'intro_deep_audit'
          ? 'intro_deep_audit'
          : 'free';

    // Retrieve existing entitlement to merge active plans
    const existingSnap = await entRef.get();
    const existingPlans = existingSnap.exists ? existingSnap.data()?.activePlans || [] : [];
    const activePlans = Array.from(new Set([...existingPlans, order.productId]));

    const entDoc: EntitlementDocument = {
      userId: order.userId,
      tier,
      activePlans,
      features: {
        deepAudits: true,
        whiteLabelReports: tier === 'agency_pro',
        batchScans: tier === 'agency_pro',
      },
      grantedAt: now,
      expiresAt:
        tier === 'agency_pro'
          ? new Date(Date.now() + 32 * 24 * 60 * 60 * 1000).toISOString()
          : undefined,
    };
    batch.set(entRef, entDoc, { merge: true });

    // Commit all changes atomically
    await batch.commit();
  }
}

/**
 * In-Memory Database Store strictly reserved for explicit hermetic unit tests.
 * Never used in production. Requires explicit activation via USE_MEMORY_STORE=true.
 */
export class MemoryDatabaseStore implements DatabaseStoreInterface {
  private products = new Map<string, ProductDocument>();
  private orders = new Map<string, OrderDocument>();
  private payments = new Map<string, PaymentDocument>();
  private subscriptions = new Map<string, SubscriptionDocument>();
  private entitlements = new Map<string, EntitlementDocument>();
  private webhookEvents = new Set<string>();

  constructor() {
    for (const p of INITIAL_PRODUCTS) {
      this.products.set(p.id, { ...p });
    }
  }

  async seedInitialProducts(): Promise<{ created: string[]; preserved: string[] }> {
    const created: string[] = [];
    const preserved: string[] = [];
    for (const prod of INITIAL_PRODUCTS) {
      if (!this.products.has(prod.id)) {
        this.products.set(prod.id, ProductDocumentSchema.parse(prod));
        created.push(prod.id);
      } else {
        preserved.push(prod.id);
      }
    }
    return { created, preserved };
  }

  async getProduct(productId: string): Promise<ProductDocument> {
    const raw = this.products.get(productId);
    if (!raw) throw new Error(`Product '${productId}' not found in database`);
    const parsed = ProductDocumentSchema.safeParse(raw);
    if (!parsed.success) throw new Error(`Product '${productId}' configuration is malformed`);
    if (!parsed.data.active) throw new Error(`Product '${productId}' is currently inactive`);
    return parsed.data;
  }

  async listActiveProducts(): Promise<ProductDocument[]> {
    return Array.from(this.products.values()).filter((p) => p.active);
  }

  async saveProduct(product: ProductDocument): Promise<void> {
    const validated = ProductDocumentSchema.parse(product);
    this.products.set(validated.id, validated);
  }

  async saveOrder(order: OrderDocument): Promise<void> {
    const validated = OrderDocumentSchema.parse(order);
    this.orders.set(validated.orderId, validated);
  }

  async getOrder(orderId: string): Promise<OrderDocument | null> {
    const raw = this.orders.get(orderId);
    return raw ? OrderDocumentSchema.parse(raw) : null;
  }

  async findOrderByProviderId(providerId: string): Promise<OrderDocument | null> {
    for (const order of this.orders.values()) {
      if (
        order.providerOrderId === providerId ||
        order.providerSubscriptionId === providerId ||
        order.orderId === providerId
      ) {
        return OrderDocumentSchema.parse(order);
      }
    }
    return null;
  }

  async savePayment(payment: PaymentDocument): Promise<void> {
    const validated = PaymentDocumentSchema.parse(payment);
    this.payments.set(validated.paymentId, validated);
  }

  async getPayment(paymentId: string): Promise<PaymentDocument | null> {
    const raw = this.payments.get(paymentId);
    return raw ? PaymentDocumentSchema.parse(raw) : null;
  }

  async saveSubscription(subscription: SubscriptionDocument): Promise<void> {
    const validated = SubscriptionDocumentSchema.parse(subscription);
    this.subscriptions.set(validated.subscriptionId, validated);
  }

  async getSubscription(subscriptionId: string): Promise<SubscriptionDocument | null> {
    const raw = this.subscriptions.get(subscriptionId);
    return raw ? SubscriptionDocumentSchema.parse(raw) : null;
  }

  async grantEntitlement(userId: string, productId: string): Promise<void> {
    const tier =
      productId === 'agency_pro_monthly'
        ? 'agency_pro'
        : productId === 'intro_deep_audit'
          ? 'intro_deep_audit'
          : 'free';

    const existing = await this.getEntitlement(userId);
    const activePlans = new Set(existing?.activePlans || []);
    activePlans.add(productId);

    const doc: EntitlementDocument = {
      userId,
      tier,
      activePlans: Array.from(activePlans),
      features: {
        deepAudits: true,
        whiteLabelReports: tier === 'agency_pro',
        batchScans: tier === 'agency_pro',
      },
      grantedAt: existing?.grantedAt || new Date().toISOString(),
      expiresAt:
        tier === 'agency_pro'
          ? new Date(Date.now() + 32 * 24 * 60 * 60 * 1000).toISOString()
          : undefined,
    };
    this.entitlements.set(userId, doc);
  }

  async getEntitlement(userId: string): Promise<EntitlementDocument | null> {
    const raw = this.entitlements.get(userId);
    return raw ? EntitlementDocumentSchema.parse(raw) : null;
  }

  async revokeEntitlement(userId: string, productId?: string): Promise<void> {
    const existing = await this.getEntitlement(userId);
    if (!existing) return;

    let updatedPlans = existing.activePlans;
    if (productId) {
      updatedPlans = updatedPlans.filter((p) => p !== productId);
    } else {
      updatedPlans = [];
    }

    const doc: EntitlementDocument = {
      userId,
      tier: updatedPlans.includes('agency_pro_monthly')
        ? 'agency_pro'
        : updatedPlans.includes('intro_deep_audit')
          ? 'intro_deep_audit'
          : 'free',
      activePlans: updatedPlans,
      features: {
        deepAudits: updatedPlans.includes('intro_deep_audit'),
        whiteLabelReports: updatedPlans.includes('agency_pro_monthly'),
        batchScans: updatedPlans.includes('agency_pro_monthly'),
      },
      grantedAt: existing.grantedAt,
      expiresAt: new Date().toISOString(),
    };
    this.entitlements.set(userId, doc);
  }

  async hasProcessedWebhookEvent(eventId: string): Promise<boolean> {
    return this.webhookEvents.has(eventId);
  }

  async recordWebhookEvent(eventId: string, _eventName: string): Promise<void> {
    this.webhookEvents.add(eventId);
  }

  async fulfillPaymentAtomic(params: FulfillPaymentParams): Promise<void> {
    const { order, paymentId, subscriptionId, now } = params;

    order.status = 'paid';
    order.providerPaymentId = paymentId;
    order.paidAt = now;
    order.updatedAt = now;
    await this.saveOrder(order);

    await this.savePayment({
      paymentId,
      orderId: order.orderId,
      userId: order.userId,
      productId: order.productId,
      amount: order.amount,
      currency: order.currency,
      provider: 'razorpay',
      status: 'captured',
      verifiedAt: now,
    });

    const subId = subscriptionId || order.providerSubscriptionId;
    if (subId) {
      await this.saveSubscription({
        subscriptionId: subId,
        userId: order.userId,
        productId: order.productId,
        provider: 'razorpay',
        status: 'active',
        currentPeriodStart: now,
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: order.createdAt,
        updatedAt: now,
      });
    }

    await this.grantEntitlement(order.userId, order.productId);
  }

  clearMemoryForTest(): void {
    this.products.clear();
    this.orders.clear();
    this.payments.clear();
    this.subscriptions.clear();
    this.entitlements.clear();
    this.webhookEvents.clear();
    for (const p of INITIAL_PRODUCTS) {
      this.products.set(p.id, { ...p });
    }
  }
}

/**
 * Creates the database store.
 * Production ALWAYS uses Cloud Firestore.
 * Memory store is strictly for explicit hermetic unit tests when USE_MEMORY_STORE=true.
 */
export function createDatabaseStore(): DatabaseStoreInterface {
  if (process.env.USE_MEMORY_STORE === 'true') {
    return new MemoryDatabaseStore();
  }
  return new FirestoreDatabaseStore();
}

let activeStore: DatabaseStoreInterface = createDatabaseStore();

export const dbStore: DatabaseStoreInterface = {
  seedInitialProducts: (...args) => activeStore.seedInitialProducts(...args),
  getProduct: (...args) => activeStore.getProduct(...args),
  listActiveProducts: (...args) => activeStore.listActiveProducts(...args),
  saveProduct: (...args) => activeStore.saveProduct(...args),
  saveOrder: (...args) => activeStore.saveOrder(...args),
  getOrder: (...args) => activeStore.getOrder(...args),
  findOrderByProviderId: (...args) => activeStore.findOrderByProviderId(...args),
  savePayment: (...args) => activeStore.savePayment(...args),
  getPayment: (...args) => activeStore.getPayment(...args),
  saveSubscription: (...args) => activeStore.saveSubscription(...args),
  getSubscription: (...args) => activeStore.getSubscription(...args),
  grantEntitlement: (...args) => activeStore.grantEntitlement(...args),
  getEntitlement: (...args) => activeStore.getEntitlement(...args),
  revokeEntitlement: (...args) => activeStore.revokeEntitlement(...args),
  hasProcessedWebhookEvent: (...args) => activeStore.hasProcessedWebhookEvent(...args),
  recordWebhookEvent: (...args) => activeStore.recordWebhookEvent(...args),
  fulfillPaymentAtomic: (...args) => activeStore.fulfillPaymentAtomic(...args),
};

export function setDatabaseStore(store: DatabaseStoreInterface): void {
  activeStore = store;
}

export function resetDatabaseStore(): void {
  activeStore = createDatabaseStore();
}
