import { auth } from '../firebase.js';

export interface ProductPlan {
  id: string;
  name: string;
  tagline: string;
  description: string;
  pricePaise: number;
  priceFormatted: string;
  currency: string;
  billingType: 'one_time' | 'recurring';
  interval?: 'month' | 'year';
  providerPlanId?: string;
  badge?: string;
  features: string[];
}

export interface ProductsResponse {
  provider: string;
  keyId: string;
  currency: string;
  products: ProductPlan[];
}

export interface CreateOrderParams {
  productId: string;
  customerEmail?: string;
  customerName?: string;
  targetUrl?: string;
  notes?: string;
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
  type?: 'order' | 'subscription';
  notes?: Record<string, string>;
}

export interface VerifyPaymentParams {
  orderId: string;
  paymentId: string;
  signature: string;
  subscriptionId?: string;
}

export interface VerifyPaymentResult {
  success: boolean;
  verified: boolean;
  orderId: string;
  paymentId: string;
  subscriptionId?: string;
  verifiedAt?: string;
  message?: string;
}

export interface CustomerEntitlement {
  userId: string;
  tier: 'free' | 'intro_deep_audit' | 'agency_pro';
  activePlans: string[];
  features: {
    deepAudits: boolean;
    whiteLabelReports: boolean;
    batchScans: boolean;
  };
}

/**
 * Loads the external Razorpay Checkout JavaScript SDK if not already present
 */
export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.warn('Failed to load Razorpay Checkout script from CDN');
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

/**
 * Fetches server-controlled product catalog from Firestore
 */
export async function fetchProducts(): Promise<ProductsResponse> {
  const res = await fetch('/api/payments/products');
  if (!res.ok) {
    throw new Error('Failed to load payment products from server');
  }
  return res.json();
}

/**
 * Creates an order on the server with Firebase Auth token
 */
export async function createPaymentOrder(
  params: CreateOrderParams
): Promise<PaymentOrderResult> {
  const token = await auth.currentUser?.getIdToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch('/api/payments/create-order', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to initialize payment order');
  }

  return res.json();
}

/**
 * Verifies Razorpay payment signature on the server with Firebase Auth token
 */
export async function verifyPayment(
  params: VerifyPaymentParams
): Promise<VerifyPaymentResult> {
  const token = await auth.currentUser?.getIdToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch('/api/payments/verify', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Payment signature verification failed');
  }

  return data;
}

/**
 * Retrieves the current customer entitlement
 */
export async function fetchCustomerEntitlement(): Promise<CustomerEntitlement | null> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) return null;

  const res = await fetch('/api/payments/entitlement', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) return null;
  const data = await res.json();
  return data.entitlement;
}

/**
 * Launches the Razorpay checkout modal
 */
export async function launchRazorpayCheckout(params: {
  order: PaymentOrderResult;
  customerEmail: string;
  customerName?: string;
  onSuccess: (result: VerifyPaymentResult) => void;
  onError: (errorMsg: string) => void;
  onDismiss?: () => void;
}) {
  const scriptLoaded = await loadRazorpayScript();
  const RazorpayConstructor = (window as any).Razorpay;

  if (!scriptLoaded || !RazorpayConstructor) {
    // If Razorpay CDN is blocked in sandbox iframe, gracefully simulate or report error without window.confirm
    if (params.order.orderId.startsWith('order_dev_') || params.order.orderId.startsWith('sub_dev_')) {
      try {
        const dummyPayId = `pay_dev_${Date.now()}`;
        const devSig = `dev_sig_${params.order.orderId}`;
        const verification = await verifyPayment({
          orderId: params.order.orderId,
          paymentId: dummyPayId,
          signature: devSig,
          subscriptionId: params.order.subscriptionId,
        });
        params.onSuccess(verification);
      } catch (err) {
        params.onError(err instanceof Error ? err.message : 'Sandbox payment verification failed');
      }
      return;
    }

    params.onError('Payment checkout SDK could not be loaded from CDN. Please check your network connection.');
    return;
  }

  const isSubscription = params.order.type === 'subscription' || Boolean(params.order.subscriptionId);

  const options: Record<string, any> = {
    key: params.order.keyId,
    name: 'LocalBiz Audit',
    description: params.order.productName,
    prefill: {
      email: params.customerEmail,
      name: params.customerName || '',
    },
    theme: {
      color: '#06b6d4', // Cyan brand color
    },
    handler: async (response: {
      razorpay_payment_id: string;
      razorpay_order_id?: string;
      razorpay_subscription_id?: string;
      razorpay_signature: string;
    }) => {
      try {
        const verification = await verifyPayment({
          orderId: response.razorpay_order_id || params.order.orderId,
          paymentId: response.razorpay_payment_id,
          signature: response.razorpay_signature,
          subscriptionId: response.razorpay_subscription_id || params.order.subscriptionId,
        });
        params.onSuccess(verification);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Payment signature verification failed';
        params.onError(message);
      }
    },
    modal: {
      ondismiss: () => {
        params.onDismiss?.();
      },
    },
  };

  if (isSubscription && params.order.subscriptionId) {
    options.subscription_id = params.order.subscriptionId;
  } else {
    options.amount = params.order.amount;
    options.currency = params.order.currency;
    options.order_id = params.order.orderId;
  }

  try {
    const rzp = new RazorpayConstructor(options);
    rzp.open();
  } catch (err) {
    params.onError(
      err instanceof Error ? err.message : 'Failed to launch checkout modal'
    );
  }
}
