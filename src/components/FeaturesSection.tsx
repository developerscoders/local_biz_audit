import React from 'react';
import { Search, Zap, Compass, ListOrdered, FileText, Mail } from 'lucide-react';

export function FeaturesSection() {
  const features = [
    {
      icon: <Search className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
      title: 'Technical SEO Analysis',
      description:
        'Verifies document titles, meta descriptions, canonical URLs, viewport tags, OpenGraph previews, and image alt text attributes across the public HTML document.',
    },
    {
      icon: <Zap className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
      title: 'Performance & Web Vitals',
      description:
        'Measures server Time to First Byte (TTFB) and queries Google PageSpeed Insights for Lighthouse mobile scores and Core Web Vitals (FCP, LCP, CLS, INP).',
    },
    {
      icon: <Compass className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
      title: 'Crawl & Indexability Signals',
      description:
        'Checks robots.txt for blocking disallow rules, discovers XML sitemaps, verifies HTTP redirect chains, and checks for accidental noindex tags.',
    },
    {
      icon: <ListOrdered className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
      title: 'Prioritized Recommendations',
      description:
        'A deterministic rules engine prioritizes verified findings into High, Medium, and Low impact actions with clear rationale and difficulty estimates.',
    },
    {
      icon: <FileText className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
      title: 'Client-Ready Reports (PDF)',
      description:
        'Export beautiful, clean reports formatted for browser print-to-PDF with ink-saving white backgrounds and no clipped cards.',
    },
    {
      icon: <Mail className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
      title: 'Outreach Pitch Assistant',
      description:
        'Generates respectful, personalized client outreach drafts linking directly to verified issues discovered during the audit. Copy and send with 1 click.',
    },
  ];

  return (
    <section id="features" className="py-20 border-t border-slate-200 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
            Built for Practitioners
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
            Everything You Need to Pitch, Audit, and Win Clients
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Stop drowning clients in 80-page automated PDF fluff. Provide concise, verified findings that lead directly to approved projects.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-white dark:bg-[#0F172A]/70 border border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-3 shadow-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center">
                {feat.icon}
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {feat.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {feat.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
