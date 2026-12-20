import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  Sparkles,
  Clock,
  ShieldCheck,
  CreditCard,
  AlertCircle,
  Copy,
  Check,
  Building2,
  Layers,
} from 'lucide-react';
import {
  fetchProducts,
  createPaymentOrder,
  launchRazorpayCheckout,
  ProductPlan,
  VerifyPaymentResult,
} from '../services/paymentService.js';
import { useAuth } from '../context/AuthContext.js';

interface OrderAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlan?: string;
  defaultUrl?: string;
}

export function OrderAuditModal({
  isOpen,
  onClose,
  defaultPlan = 'intro_deep_audit',
  defaultUrl = '',
}: OrderAuditModalProps) {
  const { user, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [url, setUrl] = useState(defaultUrl);
  const [notes, setNotes] = useState('');
  const [products, setProducts] = useState<ProductPlan[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('intro_deep_audit');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState<VerifyPaymentResult | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  // Sync state when modal opens
  useEffect(() => {
    if (isOpen) {
      if (user?.email && !email) {
        setEmail(user.email);
      }
      if (defaultUrl && !url) {
        setUrl(defaultUrl);
      }
      // Map friendly plan names or IDs
      if (defaultPlan.includes('Agency') || defaultPlan === 'agency_pro_monthly') {
        setSelectedProductId('agency_pro_monthly');
      } else {
        setSelectedProductId('intro_deep_audit');
      }

      setError(null);
      setPaymentSuccess(null);

      // Fetch active catalog from server
      fetchProducts()
        .then((res) => {
          if (res.products && res.products.length > 0) {
            setProducts(res.products);
          }
        })
        .catch((err) => {
          console.warn('Failed to load server products:', err);
        });
    }
  }, [isOpen, defaultPlan, defaultUrl, user]);

  if (!isOpen) return null;

  const currentProduct =
    products.find((p) => p.id === selectedProductId) || {
      id: selectedProductId,
      name:
        selectedProductId === 'agency_pro_monthly'
          ? 'Agency Pro Tier'
          : 'Verified Deep Audit',
      priceFormatted: selectedProductId === 'agency_pro_monthly' ? '₹799/mo' : '₹399',
      tagline:
        selectedProductId === 'agency_pro_monthly'
          ? 'For active digital consultants & SEO agencies'
          : 'Human-inspected & tailored for agency pitches',
    };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      try {
        await signInWithGoogle();
      } catch (err: unknown) {
        setError('Please sign in with Google to continue with checkout.');
        return;
      }
    }

    if (!email || !url) {
      setError('Please provide both website URL and contact email.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Create order on the server (auth token derives verified UID)
      const order = await createPaymentOrder({
        productId: selectedProductId,
        customerEmail: email,
        customerName: user?.displayName || undefined,
        targetUrl: url,
        notes: notes || undefined,
      });

      // 2. Launch Razorpay Checkout
      await launchRazorpayCheckout({
        order,
        customerEmail: email,
        customerName: user?.displayName || undefined,
        onSuccess: (result) => {
          setLoading(false);
          setPaymentSuccess(result);
        },
        onError: (errMessage) => {
          setLoading(false);
          setError(errMessage);
        },
        onDismiss: () => {
          setLoading(false);
        },
      });
    } catch (err: unknown) {
      setLoading(false);
      const msg = err instanceof Error ? err.message : 'Could not initialize payment';
      setError(msg);
    }
  };

  const handleCopyReceipt = () => {
    if (!paymentSuccess) return;
    const details = `LocalBiz Audit Receipt\nOrder ID: ${paymentSuccess.orderId}\nPayment ID: ${paymentSuccess.paymentId}\nPlan: ${currentProduct.name}\nWebsite: ${url}\nEmail: ${email}`;
    navigator.clipboard.writeText(details);
    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
      <div className="relative w-full max-w-lg p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-cyan-500/30 shadow-2xl text-slate-900 dark:text-white max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {paymentSuccess ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Payment Confirmed!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Your order has been verified and registered on our queue.
              </p>
            </div>

            {/* Receipt Details Card */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-left space-y-2.5 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Package:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {currentProduct.name} ({currentProduct.priceFormatted})
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Payment ID:</span>
                <span className="font-mono text-cyan-600 dark:text-cyan-400">
                  {paymentSuccess.paymentId}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Order ID:</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">
                  {paymentSuccess.orderId}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Target Site:</span>
                <span className="font-mono text-slate-900 dark:text-white truncate max-w-[200px]">
                  {url}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Recipient Email:</span>
                <span className="text-slate-900 dark:text-white">{email}</span>
              </div>
            </div>

            <div className="p-3 bg-cyan-50 dark:bg-cyan-950/40 rounded-lg text-[11px] text-cyan-900 dark:text-cyan-200 border border-cyan-200 dark:border-cyan-800/40 flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
              <span>
                Our technical lead will review your DOM and deliver the verified audit within 24 hours.
              </span>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleCopyReceipt}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer transition-colors"
              >
                {copiedReceipt ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Receipt</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentSuccess(null);
                  onClose();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer shadow-md transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-lg bg-cyan-100 dark:bg-cyan-950 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Order Premium Audit
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Instant, secure checkout powered by Razorpay
                </p>
              </div>
            </div>

            {!user && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 rounded-xl text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
                <div>
                  <span className="font-semibold block">Google Sign-in Required</span>
                  <span className="text-[11px] text-amber-700 dark:text-amber-300">
                    Sign in to bind purchases and entitlements to your account.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => signInWithGoogle().catch((e) => setError(e.message))}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer shrink-0 transition-colors"
                >
                  Sign in
                </button>
              </div>
            )}

            {/* Plan Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select Package
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedProductId('intro_deep_audit')}
                  className={`p-3 rounded-xl text-left border cursor-pointer transition-all ${
                    selectedProductId === 'intro_deep_audit'
                      ? 'border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/40 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-cyan-700 dark:text-cyan-400 uppercase tracking-wide">
                      Introductory
                    </span>
                    <span className="text-xs font-black font-mono text-cyan-700 dark:text-cyan-300">
                      ₹399
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Verified Deep Audit
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    1-time 24hr review
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedProductId('agency_pro_monthly')}
                  className={`p-3 rounded-xl text-left border cursor-pointer transition-all ${
                    selectedProductId === 'agency_pro_monthly'
                      ? 'border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/40 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                      Monthly
                    </span>
                    <span className="text-xs font-black font-mono text-emerald-600 dark:text-emerald-400">
                      ₹799/mo
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Agency Pro Tier
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Unlimited scans & white-label
                  </div>
                </button>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Target Website URL *
                </label>
                <input
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Your Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@agency.com"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Special Notes or Competitor URLs (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Compare against localcompetitor.com, focus on mobile impressions..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800/40 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Trust and Razorpay Badge */}
            <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                100% Encrypted & Safe
              </span>
              <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                <CreditCard className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                Razorpay Checkout (UPI, Cards, NetBanking)
              </span>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="text-xs">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px]">
                  Total Due:
                </span>
                <span className="font-bold font-mono text-base text-cyan-700 dark:text-cyan-400">
                  {currentProduct.priceFormatted}
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer shadow-md transition-colors"
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Pay {currentProduct.priceFormatted} via Razorpay</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
