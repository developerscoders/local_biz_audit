import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../../server.js';
import {
  FirestoreDatabaseStore,
  MemoryDatabaseStore,
  setDatabaseStore,
  resetDatabaseStore,
  createDatabaseStore,
  OrderDocument,
  INITIAL_PRODUCTS,
} from '../services/dbStore.js';
import { adminDb } from '../services/firebaseAdmin.js';
import { runFirestoreHealthCheck } from '../services/firestoreHealth.js';

describe('Cloud Firestore Authoritative Persistence & Error Propagation', () => {
  let app: Express;

  beforeEach(async () => {
    // Explicitly reset to clean state
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetDatabaseStore();
  });

  it('proves production Firestore store never silently falls back to memory on read failure', async () => {
    const firestoreStore = new FirestoreDatabaseStore();

    // Mock Firestore get() to simulate permission or connection failure
    const mockGet = vi.fn().mockRejectedValue(new Error('7 PERMISSION_DENIED: Missing or insufficient permissions.'));
    const mockDoc = vi.fn().mockReturnValue({ get: mockGet });
    const mockCollection = vi.fn().mockReturnValue({ doc: mockDoc });

    (firestoreStore as any).db = {
      collection: mockCollection,
    };

    // Attempting to read a product must throw the exact Firestore error, NOT return a fallback object
    await expect(firestoreStore.getProduct('intro_deep_audit')).rejects.toThrow(
      '7 PERMISSION_DENIED: Missing or insufficient permissions.'
    );

    expect(mockCollection).toHaveBeenCalledWith('products');
    expect(mockDoc).toHaveBeenCalledWith('intro_deep_audit');
  });

  it('proves production Firestore store throws error when write fails instead of reporting success', async () => {
    const firestoreStore = new FirestoreDatabaseStore();

    const mockSet = vi.fn().mockRejectedValue(new Error('14 UNAVAILABLE: Cloud Firestore backend unreachable.'));
    const mockDoc = vi.fn().mockReturnValue({ set: mockSet });
    const mockCollection = vi.fn().mockReturnValue({ doc: mockDoc });

    (firestoreStore as any).db = {
      collection: mockCollection,
    };

    const orderPayload: OrderDocument = {
      orderId: 'order_test_write_failure',
      userId: 'user_123',
      productId: 'intro_deep_audit',
      productName: 'Verified Deep Audit',
      amount: 39900,
      currency: 'INR',
      provider: 'razorpay',
      providerOrderId: 'order_test_write_failure',
      status: 'created',
      customerEmail: 'client@example.com',
      targetUrl: 'https://example.com',
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await expect(firestoreStore.saveOrder(orderPayload)).rejects.toThrow(
      '14 UNAVAILABLE: Cloud Firestore backend unreachable.'
    );
  });

  it('ensures failed database writes do not produce successful payment-verification responses', async () => {
    // Mock the store to simulate a database failure during atomic fulfillment
    const failingStore = new MemoryDatabaseStore();
    failingStore.fulfillPaymentAtomic = vi.fn().mockRejectedValue(
      new Error('Firestore transaction aborted: quota or connection exceeded')
    );
    setDatabaseStore(failingStore);

    app = await createApp();

    // 1. Create order in memory store so it exists
    await failingStore.saveOrder({
      orderId: 'order_fail_test',
      userId: 'user_fail_test',
      productId: 'intro_deep_audit',
      productName: 'Verified Deep Audit',
      amount: 39900,
      currency: 'INR',
      provider: 'razorpay',
      providerOrderId: 'order_fail_test',
      status: 'created',
      customerEmail: 'user@example.com',
      targetUrl: 'https://target.com',
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 2. Attempt verification
    const res = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', 'Bearer test-token-user_fail_test')
      .send({
        orderId: 'order_fail_test',
        paymentId: 'pay_fail_test_123',
        signature: 'dev_sig_order_fail_test',
      });

    // Verification must FAIL with 500 and not grant payment or confirmation
    expect(res.status).toBe(500);
    expect(res.body.code).toBe('VERIFICATION_ERROR');
    expect(res.body.success).toBeUndefined();
    expect(res.body.verified).toBeUndefined();
  });

  it('product seeding preserves existing admin-modified documents and creates missing ones', async () => {
    const firestoreStore = new FirestoreDatabaseStore();

    const existingDocData = {
      id: 'intro_deep_audit',
      name: 'Custom Admin Name',
      description: 'Customized description by business owner',
      pricePaise: 49900, // Custom price
      priceFormatted: '₹499',
      currency: 'INR',
      billingType: 'one_time',
      active: true,
      features: ['Custom feature'],
    };

    const mockSet = vi.fn().mockResolvedValue({});

    const mockDoc = vi.fn((docId: string) => {
      if (docId === 'intro_deep_audit') {
        // Document already exists in Firestore
        return {
          get: vi.fn().mockResolvedValue({ exists: true, data: () => existingDocData }),
          set: mockSet,
        };
      }
      // Document is missing in Firestore
      return {
        get: vi.fn().mockResolvedValue({ exists: false, data: () => null }),
        set: mockSet,
      };
    });

    (firestoreStore as any).db = {
      collection: vi.fn().mockReturnValue({ doc: mockDoc }),
    };

    const result = await firestoreStore.seedInitialProducts();

    // intro_deep_audit existed -> preserved, NOT overwritten
    expect(result.preserved).toContain('intro_deep_audit');
    // agency_pro_monthly was missing -> created
    expect(result.created).toContain('agency_pro_monthly');

    // set() should only have been called for agency_pro_monthly, NEVER for intro_deep_audit
    expect(mockSet).toHaveBeenCalledTimes(1);
  });

  it('verifies a successful order write can be read back from store', async () => {
    const memoryStore = new MemoryDatabaseStore();
    const order: OrderDocument = {
      orderId: 'order_readback_test_99',
      userId: 'user_readback_99',
      productId: 'intro_deep_audit',
      productName: 'Verified Deep Audit',
      amount: 39900,
      currency: 'INR',
      provider: 'razorpay',
      providerOrderId: 'order_readback_test_99',
      status: 'created',
      customerEmail: 'test@readback.com',
      targetUrl: 'https://readback.com',
      notes: 'Test notes',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await memoryStore.saveOrder(order);
    const retrieved = await memoryStore.getOrder('order_readback_test_99');

    expect(retrieved).toBeDefined();
    expect(retrieved?.orderId).toBe('order_readback_test_99');
    expect(retrieved?.userId).toBe('user_readback_99');
    expect(retrieved?.amount).toBe(39900);
    expect(retrieved?.status).toBe('created');
  });

  it('runs firestore health check and safely reports diagnostic status', async () => {
    const report = await runFirestoreHealthCheck();

    expect(report.projectId).toBe('gen-lang-client-0939493240');
    expect(report.databaseId).toBe('ai-studio-localbizaudit-9869d8b5-cd31-4e8f-994f-2e4e71187fda');
    expect(report.checks.adminAppInitialized).toBe(true);

    if (report.status === 'unhealthy') {
      // Accurately reports missing IAM role or credentials without crashing
      expect(report.errorCode).toBeDefined();
      expect(report.diagnosticAdvice).toContain('Cloud Datastore');
    }
  });

  it('GET /api/health/firestore exposes health status without leaking secrets', async () => {
    app = await createApp();
    const res = await request(app).get('/api/health/firestore');

    // Status will be 200 (if connected) or 503 (if missing IAM in testing runner)
    expect([200, 503]).toContain(res.status);
    expect(res.body.projectId).toBe('gen-lang-client-0939493240');
    expect(res.body.databaseId).toBe('ai-studio-localbizaudit-9869d8b5-cd31-4e8f-994f-2e4e71187fda');
    expect(res.body.checks).toBeDefined();
    // Verify no private key or token is leaked
    const jsonStr = JSON.stringify(res.body);
    expect(jsonStr).not.toContain('private_key');
    expect(jsonStr).not.toContain('secret');
  });
});
