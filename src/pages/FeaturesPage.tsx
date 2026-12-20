import React from 'react';
import { FeaturesSection } from '../components/FeaturesSection.js';
import { useNavigate } from 'react-router-dom';
import { Search, ShieldCheck, ArrowRight } from 'lucide-react';
import { Interactive3DButton } from '../components/Interactive3DButton.js';

export function FeaturesPage() {
  const navigate = useNavigate();

  return (
    <div className="py-8 space-y-12">
      <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          Comprehensive Website Audit Capabilities
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          LocalBiz Audit tests every critical on-page, performance, and crawlability signal modern search engines and human clients look for.
        </p>
      </div>

      <FeaturesSection />

      <div className="max-w-4xl mx-auto px-4 text-center">
        <div className="p-8 rounded-2xl bg-gradient-to-r from-cyan-500/10 to-violet-500/10 border border-cyan-500/20 space-y-4">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            Ready to audit your client's website?
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Get instant findings in under 8 seconds. No account or credit card required.
          </p>
          <div className="pt-2">
            <Interactive3DButton
              variant="primary"
              onClick={() => navigate('/audit')}
              icon={<Search className="w-4 h-4" />}
            >
              Start Free Audit
            </Interactive3DButton>
          </div>
        </div>
      </div>
    </div>
  );
}
