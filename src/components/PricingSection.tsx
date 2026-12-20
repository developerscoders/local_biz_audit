import React from 'react';
import { Check } from 'lucide-react';
import { Interactive3DButton } from './Interactive3DButton.js';
import { useNavigate } from 'react-router-dom';

interface PricingSectionProps {
  onSelectPlan: (planName: string) => void;
  onAuditFree?: () => void;
}

export function PricingSection({ onSelectPlan, onAuditFree }: PricingSectionProps) {
  const navigate = useNavigate();

  const handleFreeClick = () => {
    if (onAuditFree) {
      onAuditFree();
    } else {
      navigate('/audit');
    }
  };

  return (
    <section id="pricing" className="py-20 border-t border-slate-200 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
            Simple, Transparent Pricing
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
            Start Free. Upgrade for Human-Verified Deep Audits.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Run free technical scans anytime without registering. Order our introductory expert-verified deep audit when pitching high-value local business clients.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {/* Plan 1: Free Scan */}
          <div className="p-7 rounded-2xl bg-white dark:bg-[#0F172A]/70 border border-slate-200 dark:border-slate-800/80 flex flex-col justify-between shadow-sm">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Free Instant Audit</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">For freelancers checking individual client sites</p>
              </div>

              <div className="text-3xl font-black font-mono text-slate-900 dark:text-white tabular-nums">
                ₹0 <span className="text-xs text-slate-500 font-normal">/ forever</span>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Full on-page technical SEO scanner</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Google PageSpeed Insights & Web Vitals</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Robots.txt & XML sitemap discovery</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Print-ready PDF export (ink-saving)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>1-click client outreach email generator</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={handleFreeClick}
              className="mt-8 w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer border border-slate-300 dark:border-slate-700"
            >
              Run Free Audit Now
            </button>
          </div>

          {/* Plan 2: Introductory Deep Audit (FEATURED HERO TIER) */}
          <div className="relative p-7 rounded-2xl bg-white dark:bg-[#0F172A] border-2 border-cyan-500 dark:border-cyan-400 shadow-md dark:shadow-[0_12px_40px_-10px_rgba(34,211,238,0.3)] flex flex-col justify-between">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-cyan-500 dark:bg-gradient-to-r dark:from-cyan-400 dark:to-cyan-300 text-slate-950 text-[11px] font-extrabold rounded-full shadow-md uppercase tracking-wider">
              Introductory Offer
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Verified Deep Audit
                </h3>
                <p className="text-xs text-cyan-800 dark:text-cyan-300/80 mt-1">
                  Human-inspected & tailored for agency pitches
                </p>
              </div>

              <div className="text-3xl font-black font-mono text-cyan-700 dark:text-cyan-400 tabular-nums">
                ₹399 <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">/ one-time review</span>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-200 pt-2 border-t border-slate-100 dark:border-slate-800">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span><strong>Everything in Free tier</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span>Manual senior engineer review of DOM & JS</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span>Top 3 competitor speed & ranking comparison</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span>Custom Schema.org code ready to paste</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span>24-hour delivery directly to your inbox</span>
                </li>
              </ul>
            </div>

            <Interactive3DButton
              variant="primary"
              onClick={() => onSelectPlan('Introductory Deep Audit (₹399)')}
              className="mt-8 w-full text-xs py-3"
            >
              Request Deep Audit (₹399)
            </Interactive3DButton>
          </div>

          {/* Plan 3: Agency Solo / Pro Monthly */}
          <div className="p-7 rounded-2xl bg-white dark:bg-[#0F172A]/70 border border-slate-200 dark:border-slate-800/80 flex flex-col justify-between shadow-sm">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Agency Pro</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">For active digital consultants & SEO agencies</p>
              </div>

              <div className="text-3xl font-black font-mono text-slate-900 dark:text-white tabular-nums">
                ₹799 <span className="text-xs text-slate-500 font-normal">/ month</span>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Unlimited technical website scans</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>White-label PDF reports with your agency logo</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Batch audit 10 competitor URLs at once</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Priority email support & feature requests</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onSelectPlan('Agency Pro (₹799/mo)')}
              className="mt-8 w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer border border-slate-300 dark:border-slate-700"
            >
              Get Agency Pro (₹799/mo)
            </button>
          </div>
        </div>

        {/* Razorpay Secure Payment Notice */}
        <div className="mt-10 p-4 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-center max-w-xl mx-auto text-xs text-slate-600 dark:text-slate-400">
          <p>
            Secure instant payments powered by Razorpay (UPI, Debit/Credit Cards & NetBanking). Verified manual audit deliverables delivered within 24 hours.
          </p>
        </div>
      </div>
    </section>
  );
}
