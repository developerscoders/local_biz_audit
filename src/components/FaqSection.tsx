import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: 'What exactly does LocalBiz Audit check?',
      a: 'We inspect the live HTML document, HTTP headers, and network performance of any public URL. Checks include: Document title and length, meta description, canonical URL, index directives (robots noindex/nofollow), H1 and heading structure, missing image alt attributes, viewport responsiveness, OpenGraph and Twitter card previews, Schema.org JSON-LD structured data, HTTPS protocol status, mixed-content assets, robots.txt directives, XML sitemap discovery, internal broken links, server TTFB response latency, and Google PageSpeed Insights Core Web Vitals.',
    },
    {
      q: 'Does fixing these issues guarantee higher Google rankings?',
      a: 'No ethical SEO professional or software tool can guarantee specific ranking positions. Search engines weigh hundreds of signals including backlink authority, user search intent, content quality, and geographic proximity. However, resolving verified technical blockers (like broken links, noindex directives, missing mobile viewports, or sluggish latency) removes major roadblocks that prevent search engines from indexing and ranking your pages effectively.',
    },
    {
      q: 'Why can some scans fail or return partial results?',
      a: 'Scans may fail if a website blocks automated crawlers (e.g., Cloudflare Under Attack mode, aggressive rate limits, or geo-IP blocking), if the host takes longer than our 10-second timeout to respond, or if the URL points to a non-HTML file. In addition, Google PageSpeed Insights may occasionally be throttled by Google’s API quotas; when this happens, on-page technical SEO and latency diagnostics are still presented without failing your report.',
    },
    {
      q: 'Is an account or sign-up required to view audit results?',
      a: 'No. LocalBiz Audit was built to be immediately useful for practitioners without forcing registration. You can enter any public website, view the live scores and verified findings, copy the outreach pitch, and print a client-ready PDF report without ever creating an account.',
    },
    {
      q: 'How is customer and scanned website data handled?',
      a: 'We only scan publicly accessible pages. We do not store complete website HTML copies in persistent databases, nor do we forward private cookies, authentication credentials, or personal telemetry to third parties. Our outbound fetch engine enforces strict SSRF protections that prevent scanning private or internal IP ranges.',
    },
    {
      q: 'What is included in the ₹399 introductory paid audit?',
      a: 'Our ₹399 introductory audit is a human-reviewed, deep-dive evaluation. A senior technical engineer inspects client-side JavaScript execution, compares Core Web Vitals against top local competitors, and provides custom-authored Schema.org JSON-LD code tailored specifically to your business niche. Reports are delivered via email within 24 hours.',
    },
  ];

  return (
    <section id="faq" className="py-20 border-t border-slate-200 dark:border-slate-800/80">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14 space-y-3">
          <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
            Clear Answers
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Honest, transparent answers about our audit methodology, data handling, and limitations.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-white dark:bg-[#0F172A]/70 border border-slate-200 dark:border-slate-800/80 overflow-hidden transition-colors shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {faq.q}
                  </span>
                  <span className="text-slate-400 shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/60">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
