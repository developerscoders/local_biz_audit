import React from 'react';
import { FaqSection } from '../components/FaqSection.js';
import { useNavigate } from 'react-router-dom';
import { Interactive3DButton } from '../components/Interactive3DButton.js';
import { Search } from 'lucide-react';

export function FaqPage() {
  const navigate = useNavigate();

  return (
    <div className="py-8 space-y-12">
      <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Everything you need to know about our audit engine, data privacy, and manual fulfillment process.
        </p>
      </div>

      <FaqSection />

      <div className="text-center pt-6">
        <Interactive3DButton
          variant="primary"
          onClick={() => navigate('/audit')}
          icon={<Search className="w-4 h-4" />}
        >
          Run an Audit
        </Interactive3DButton>
      </div>
    </div>
  );
}
