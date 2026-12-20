import React from 'react';
import { PricingSection } from '../components/PricingSection.js';
import { FaqSection } from '../components/FaqSection.js';

interface PricingPageProps {
  onSelectPlan: (plan: string) => void;
  onAuditFree: () => void;
}

export function PricingPage({ onSelectPlan, onAuditFree }: PricingPageProps) {
  return (
    <div className="py-8 space-y-12">
      <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          Flexible Pricing for Freelancers & Agencies
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Start for free with on-demand technical scans. Order manual deep-dive audits fulfilled within 24 hours when pitching high-ticket client contracts.
        </p>
      </div>

      <PricingSection onSelectPlan={onSelectPlan} onAuditFree={onAuditFree} />
      <FaqSection />
    </div>
  );
}
