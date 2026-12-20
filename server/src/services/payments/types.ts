export interface ProductPlan {
  id: string;
  name: string;
  tagline: string;
  description: string;
  pricePaise: number; // Integer paise
  priceFormatted: string;
  currency: string;
  billingType: 'one_time' | 'recurring';
  interval?: 'month' | 'year';
  providerPlanId?: string;
  badge?: string;
  features: string[];
}

export interface CreateOrderParams {
  productId: string;
  customerEmail: string;
  customerName?: string;
  targetUrl?: string;
  notes?: string;
  userId: string; // Authoritative customer UID from verified Firebase ID token
}

export interface PaymentOrderResult {
  orderId: string;
  subscriptionId?: string;
  amount: number;
  currency: string;
  provider: 'razorpay';
  keyId: string;
  productId: string;
  productName: string;
  type: 'order' | 'subscription';
  notes?: Record<string, string>;
}

export interface VerifyPaymentParams {
  orderId: string;
  paymentId: string;
  signature: string;
  subscriptionId?: string;
}

export interface VerifyPaymentResult {
  verified: boolean;
  orderId: string;
  paymentId: string;
  subscriptionId?: string;
  message?: string;
}

export interface PaymentProvider {
  name: string;
  createOrder(params: CreateOrderParams): Promise<PaymentOrderResult>;
  verifyPayment(params: VerifyPaymentParams): Promise<VerifyPaymentResult>;
  verifyWebhookSignature?(rawBody: string, signature: string): boolean;
}
