import React, { useState } from 'react';
import { Globe, Search, ArrowRight } from 'lucide-react';
import { Interactive3DButton } from './Interactive3DButton.js';

interface AuditFormProps {
  onSubmit: (params: { url: string; includePerformance: boolean; includeLinks: boolean }) => void;
  onSampleClick?: () => void;
  isLoading: boolean;
  initialUrl?: string;
}

export function AuditForm({ onSubmit, onSampleClick, isLoading, initialUrl = '' }: AuditFormProps) {
  const [url, setUrl] = useState(initialUrl);
  const [includePerformance, setIncludePerformance] = useState(true);
  const [includeLinks, setIncludeLinks] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();

    if (!trimmed) {
      setValidationError('Please enter a website URL');
      return;
    }

    if (trimmed.length > 2048) {
      setValidationError('URL exceeds maximum permitted length');
      return;
    }

    if (/^localhost/i.test(trimmed) || /^127\./.test(trimmed)) {
      setValidationError('Localhost and private IP addresses cannot be scanned');
      return;
    }

    setValidationError(null);
    onSubmit({
      url: trimmed,
      includePerformance,
      includeLinks,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
      <div className="relative flex flex-col sm:flex-row items-stretch gap-2.5 p-2 rounded-2xl bg-white dark:bg-[#0F172A]/90 border border-slate-300 dark:border-slate-700/80 shadow-md dark:shadow-[0_12px_40px_-10px_rgba(0,0,0,0.5)] focus-within:border-cyan-500 dark:focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-500/20 transition-all duration-200">
        <div className="relative flex-1 flex items-center pl-3">
          <Globe className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0" />
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="example.com or https://client-website.com"
            disabled={isLoading}
            className="w-full px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-transparent focus:outline-none"
            aria-label="Website URL to audit"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Interactive3DButton
            type="submit"
            variant="primary"
            loading={isLoading}
            className="w-full sm:w-auto text-sm py-3 px-6"
            icon={<Search className="w-4 h-4" />}
          >
            Run Free Audit
          </Interactive3DButton>
        </div>
      </div>

      {validationError && (
        <p className="mt-2 text-xs text-rose-600 dark:text-rose-400 pl-2">
          {validationError}
        </p>
      )}

      {/* Options and Sample Report Link */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-y-2 text-xs text-slate-600 dark:text-slate-400 px-1">
        <div className="flex items-center gap-5">
          <label className="flex items-center gap-2 cursor-pointer select-none hover:text-slate-900 dark:hover:text-slate-200">
            <input
              type="checkbox"
              checked={includePerformance}
              onChange={(e) => setIncludePerformance(e.target.checked)}
              className="rounded bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-cyan-600 dark:text-cyan-400 focus:ring-0 focus:ring-offset-0 cursor-pointer"
            />
            <span>PageSpeed Insights</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer select-none hover:text-slate-900 dark:hover:text-slate-200">
            <input
              type="checkbox"
              checked={includeLinks}
              onChange={(e) => setIncludeLinks(e.target.checked)}
              className="rounded bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-cyan-600 dark:text-cyan-400 focus:ring-0 focus:ring-offset-0 cursor-pointer"
            />
            <span>Check 404 links</span>
          </label>
        </div>

        {onSampleClick && (
          <button
            type="button"
            onClick={onSampleClick}
            className="text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300 font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>Or load interactive sample report</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </form>
  );
}
