import React from 'react';
import { Globe, ShieldCheck, Share2 } from 'lucide-react';

export function HowItWorksSection() {
  const steps = [
    {
      step: '01',
      title: 'Enter Target Website URL',
      description:
        'Submit any publicly accessible business website. Our safe outbound engine validates the host against SSRF protection policies.',
      icon: <Globe className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
    },
    {
      step: '02',
      title: 'Automated Safe Scan',
      description:
        'We fetch the HTML document, analyze header directives, crawl robots.txt and sitemaps, sample internal links, and query PageSpeed.',
      icon: <ShieldCheck className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
    },
    {
      step: '03',
      title: 'Export & Pitch Recommendations',
      description:
        'Review prioritized fixes, copy a personalized outreach email for the business owner, or print a clean PDF report to close new work.',
      icon: <Share2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
    },
  ];

  return (
    <section id="how-it-works" className="py-20 border-t border-slate-200 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
            Simple 3-Step Workflow
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
            From Unknown Flaws to Client Proposals in Seconds
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Fast, zero-login workflow built for busy web designers and agency founders.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {steps.map((item, idx) => (
            <div
              key={idx}
              className="relative p-6 rounded-2xl bg-white dark:bg-[#0F172A]/70 border border-slate-200 dark:border-slate-800/80 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black font-mono text-cyan-600 dark:text-cyan-400/80">
                  {item.step}
                </span>
                <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center">
                  {item.icon}
                </div>
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {item.title}
              </h3>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
