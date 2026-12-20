import React from 'react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800/80 py-12 bg-slate-100 dark:bg-[#080D19] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800/80">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-gradient-to-tr from-cyan-500 to-violet-500 flex items-center justify-center text-slate-950 font-black text-xs">
                LA
              </span>
              <span className="text-base font-bold text-slate-900 dark:text-white">
                LocalBiz <span className="text-cyan-600 dark:text-cyan-400">Audit</span>
              </span>
              <span className="ml-2 text-[10px] font-mono text-cyan-700 dark:text-cyan-400 uppercase tracking-widest px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 border border-cyan-200 dark:border-cyan-800/60">
                Beta
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm">
              Website technical SEO and performance intelligence platform for digital practitioners, consultants, and agencies.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
            <Link to="/audit" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">Audit Tool</Link>
            <Link to="/features" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">Capabilities</Link>
            <Link to="/how-it-works" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">How It Works</Link>
            <Link to="/pricing" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">Pricing</Link>
            <Link to="/faq" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">FAQ</Link>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} LocalBiz Audit. Built with verified diagnostics & SSRF protection.</p>
          <p className="text-[11px]">
            Audits reflect public HTML and server telemetry at time of scan. Results do not guarantee specific Google rankings.
          </p>
        </div>
      </div>
    </footer>
  );
}
