import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import {
  PaymentProvider,
  CreateOrderParams,
  PaymentOrderResult,
  VerifyPaymentParams,
  VerifyPaymentResult,
} from './types.js';
import { getProductById } from './catalog.js';

function cleanEnv(val: string | undefined): string {
  if (!val || val === 'undefined' || val === 'null') return '';
  return val.trim();
}

export class RazorpayPaymentProvider implements PaymentProvider {
  public readonly name = 'razorpay';
  private razorpayClient: Razorpay | null = null;
  private keyId: string;
  private keySecret: string;
  private webhookSecret: string;

  constructor() {
    this.keyId = cleanEnv(process.env.RAZORPAY_KEY_ID);
    this.keySecret = cleanEnv(process.env.RAZORPAY_KEY_SECRET);
    this.webhookSecret = cleanEnv(process.env.RAZORPAY_WEBHOOK_SECRET);

    if (this.keyId && this.keySecret) {
      try {
        this.razorpayClient = new Razorpay({
          key_id: this.keyId,
          key_secret: this.keySecret,
        });
      } catch (err) {
        console.error('Failed to initialize Razorpay client:', err);
      }
    }
  }

  public getKeyId(): string {
    return cleanEnv(process.env.RAZORPAY_KEY_ID) || this.keyId || 'rzp_test_placeholder';
  }

  public isConfigured(): boolean {
    const key = cleanEnv(process.env.RAZORPAY_KEY_ID) || this.keyId;
    const secret = cleanEnv(process.env.RAZORPAY_KEY_SECRET) || this.keySecret;
    return Boolean(key && secret);
  }

  /**
   * Creates an order or genuine subscription with Razorpay based on Firestore product config.
   * Never accepts client-supplied prices, intervals, or currencies.
   */
  async createOrder(params: CreateOrderParams): Promise<PaymentOrderResult> {
    // 1. Fetch authoritative product from Firestore
    const product = await getProductById(params.productId);
    if (!product) {
      throw new Error(`Product '${params.productId}' is invalid or not found in database`);
    }

    const receipt = `rcpt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const notes: Record<string, string> = {
      productId: product.id,
      productName: product.name,
      userId: params.userId,
      customerEmail: params.customerEmail,
      targetUrl: params.targetUrl || '',
      notes: (params.notes || '').slice(0, 255),
    };

    // 2. Handle recurring subscriptions
    if (product.billingType === 'recurring') {
      if (this.razorpayClient) {
        try {
          const subscription = await (this.razorpayClient as any).subscriptions.create({
            plan_id: product.providerPlanId || 'plan_agency_pro_monthly',
            total_count: 12, // 12 monthly cycles default
            quantity: 1,
            customer_notify: 1,
            notes,
          });

          return {
            orderId: subscription.id,
            subscriptionId: subscription.id,
            amount: product.pricePaise,
            currency: product.currency,
            provider: 'razorpay',
            keyId: this.keyId,
            productId: product.id,
            productName: product.name,
            type: 'subscription',
            notes,
          };
        } catch (err: unknown) {
          const errMsg = err instanceof Error ? err.message : String(err);
          console.error('Razorpay subscription creation error:', err);
          throw new Error(`Razorpay subscription creation failed: ${errMsg}`);
        }
      }

      // Sandbox / dev subscription
      const devSubId = `sub_dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      return {
        orderId: devSubId,
        subscriptionId: devSubId,
        amount: product.pricePaise,
        currency: product.currency,
        provider: 'razorpay',
        keyId: this.keyId || 'rzp_test_localbiz_sandbox',
        productId: product.id,
        productName: product.name,
        type: 'subscription',
        notes,
      };
    }

    // 3. Handle one-time audit orders
    if (this.razorpayClient) {
      try {
        const order = await this.razorpayClient.orders.create({
          amount: product.pricePaise,
          currency: product.currency,
          receipt,
          notes,
        });

        return {
          orderId: order.id,
          amount: product.pricePaise,
          currency: product.currency,
          provider: 'razorpay',
          keyId: this.keyId,
          productId: product.id,
          productName: product.name,
          type: 'order',
          notes,
        };
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : String(err);
        console.error('Razorpay order creation error:', err);
        throw new Error(`Razorpay order creation failed: ${errMsg}`);
      }
    }

    // Sandbox / dev order
    const devOrderId = `order_dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    return {
      orderId: devOrderId,
      amount: product.pricePaise,
      currency: product.currency,
      provider: 'razorpay',
      keyId: this.keyId || 'rzp_test_localbiz_sandbox',
      productId: product.id,
      productName: product.name,
      type: 'order',
      notes,
    };
  }

  /**
   * Verifies payment or subscription signature cryptographically
   */
  async verifyPayment(params: VerifyPaymentParams): Promise<VerifyPaymentResult> {
    const { orderId, paymentId, signature, subscriptionId } = params;

    if (!orderId || !paymentId || !signature) {
      return {
        verified: false,
        orderId,
        paymentId,
        message: 'Missing orderId, paymentId, or signature for verification',
      };
    }

    // Live or test key verification with configured secret
    const secret = cleanEnv(process.env.RAZORPAY_KEY_SECRET) || this.keySecret;
    if (secret) {
      try {
        // Razorpay signature formula:
        // For orders: HMAC-SHA256(order_id + '|' + payment_id, secret)
        // For subscriptions: HMAC-SHA256(payment_id + '|' + subscription_id, secret)
        const isSubscription = Boolean(subscriptionId || orderId.startsWith('sub_'));
        const payload = isSubscription
          ? `${paymentId}|${subscriptionId || orderId}`
          : `${orderId}|${paymentId}`;

        const expectedSignature = crypto
          .createHmac('sha256', secret)
          .update(payload)
          .digest('hex');

        const expectedBuf = Buffer.from(expectedSignature, 'utf8');
        const signatureBuf = Buffer.from(signature, 'utf8');

        if (expectedBuf.length !== signatureBuf.length) {
          return {
            verified: false,
            orderId,
            paymentId,
            subscriptionId,
            message: 'Signature length mismatch',
          };
        }

        const isMatch = crypto.timingSafeEqual(expectedBuf, signatureBuf);
        return {
          verified: isMatch,
          orderId,
          paymentId,
          subscriptionId,
          message: isMatch ? 'Signature verified successfully' : 'Invalid payment signature',
        };
      } catch (err) {
        return {
          verified: false,
          orderId,
          paymentId,
          subscriptionId,
          message: `Verification failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    // Development sandbox verification
    if (
      orderId.startsWith('order_dev_') ||
      orderId.startsWith('sub_dev_') ||
      signature.startsWith('dev_sig_')
    ) {
      return {
        verified: true,
        orderId,
        paymentId,
        subscriptionId,
        message: 'Sandbox signature accepted (Development mode)',
      };
    }

    return {
      verified: false,
      orderId,
      paymentId,
      subscriptionId,
      message: 'Razorpay secret key not configured and order is not a sandbox order',
    };
  }

  /**
   * Verifies Razorpay webhook payload signature against raw request body
   */
  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const secret =
      cleanEnv(process.env.RAZORPAY_WEBHOOK_SECRET) ||
      this.webhookSecret;
    // In dev / sandbox mode without secrets configured, allow webhook testing
    if (!secret) {
      return true;
    }
    if (!signature || !rawBody) return false;

    try {
      const expected = crypto
        .createHmac('sha256', secret)
        .update(rawBody)
        .digest('hex');

      const expectedBuf = Buffer.from(expected, 'utf8');
      const sigBuf = Buffer.from(signature, 'utf8');

      if (expectedBuf.length !== sigBuf.length) return false;
      return crypto.timingSafeEqual(expectedBuf, sigBuf);
    } catch {
      return false;
    }
  }
}
