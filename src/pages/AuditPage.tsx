import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AuditForm } from '../components/AuditForm.js';
import { Dashboard } from '../components/Dashboard.js';
import { PrintReportView } from '../components/PrintReportView.js';
import { AuditReport } from '../types/audit.js';
import { ShieldCheck, Search, Sparkles, CheckCircle2 } from 'lucide-react';

interface AuditPageProps {
  report: AuditReport | null;
  isLoading: boolean;
  onAuditSubmit: (params: { url: string; includePerformance: boolean; includeLinks: boolean }) => void;
  onNewScan: () => void;
  onOpenOutreach: () => void;
  onOpenOrder: () => void;
}

export function AuditPage({
  report,
  isLoading,
  onAuditSubmit,
  onNewScan,
  onOpenOutreach,
  onOpenOrder,
}: AuditPageProps) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const urlParam = searchParams.get('url');

  useEffect(() => {
    if (urlParam && !report && !isLoading) {
      onAuditSubmit({
        url: urlParam,
        includePerformance: true,
        includeLinks: true,
      });
    }
  }, [urlParam, report, isLoading, onAuditSubmit]);

  if (report) {
    return (
      <div className="py-6">
        <Dashboard
          report={report}
          onNewScan={onNewScan}
          onOpenOutreach={onOpenOutreach}
          onOpenOrder={onOpenOrder}
        />
        <PrintReportView report={report} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-8">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-100 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-500/30 text-xs font-semibold text-cyan-800 dark:text-cyan-300">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Instant Website Intelligence Scanner</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Audit Any Website
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
          Enter a public domain below to inspect SEO metadata, Core Web Vitals, mobile responsiveness, and internal links.
        </p>
      </div>

      <div className="max-w-xl mx-auto">
        <AuditForm
          onSubmit={onAuditSubmit}
          onSampleClick={() => navigate('/sample')}
          isLoading={isLoading}
          initialUrl={urlParam || ''}
        />
      </div>

      {/* Checklist Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 text-left">
        <div className="p-4 rounded-xl bg-white dark:bg-[#0F172A]/70 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="text-cyan-600 dark:text-cyan-400 font-bold text-xs uppercase tracking-wider">
            Technical SEO
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Title, meta description, canonical, robots meta, H1-H3 headings, image alt attributes, and JSON-LD structured data.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#0F172A]/70 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="text-cyan-600 dark:text-cyan-400 font-bold text-xs uppercase tracking-wider">
            Core Web Vitals
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Time to First Byte (TTFB), Largest Contentful Paint (LCP), First Contentful Paint (FCP), and Cumulative Layout Shift (CLS).
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#0F172A]/70 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="text-cyan-600 dark:text-cyan-400 font-bold text-xs uppercase tracking-wider">
            Crawl & Links
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Robots.txt directive parsing, XML sitemap validation, redirect hop detection, and internal 404 broken link detection.
          </p>
        </div>
      </div>
    </div>
  );
}
