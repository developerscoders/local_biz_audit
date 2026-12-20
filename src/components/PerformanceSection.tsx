import React from 'react';
import { PerformanceData } from '../types/audit.js';
import { AlertCircle, Info, CheckCircle2 } from 'lucide-react';
import { ScoreRing } from './ScoreRing.js';

interface PerformanceSectionProps {
  performance: PerformanceData;
  responseTimeMs: number;
}

export function PerformanceSection({ performance, responseTimeMs }: PerformanceSectionProps) {
  const cwv = performance.coreWebVitals;
  const lab = performance.labMetrics;

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Lighthouse Score */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A]/80 border border-slate-200 dark:border-slate-800/80 shadow-sm flex items-center justify-between gap-4">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Lighthouse Score</span>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">Mobile Performance</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {performance.available ? 'Simulated mobile device' : 'Not available'}
            </p>
          </div>
          {performance.available && typeof performance.score === 'number' ? (
            <ScoreRing score={performance.score} size={76} strokeWidth={6} />
          ) : (
            <div className="text-xs text-slate-400 dark:text-slate-500 italic">N/A</div>
          )}
        </div>

        {/* Server Response Latency */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A]/80 border border-slate-200 dark:border-slate-800/80 shadow-sm">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Time to First Byte</span>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums mt-1">
            {responseTimeMs}<span className="text-xs text-slate-400 font-normal">ms</span>
          </div>
          <div className="text-[11px] mt-2 flex items-center gap-1.5 font-medium">
            {responseTimeMs < 600 ? (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Optimal (&lt; 600ms)
              </span>
            ) : responseTimeMs < 1500 ? (
              <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Moderate Latency
              </span>
            ) : (
              <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Sluggish Response
              </span>
            )}
          </div>
        </div>

        {/* Diagnostic Mode */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A]/80 border border-slate-200 dark:border-slate-800/80 shadow-sm">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Measurement Source</span>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1 capitalize">
            {performance.source === 'pagespeed' ? 'Google PageSpeed API' : 'Synthetic Server Probe'}
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {performance.available
              ? 'Real-world CrUX data + Lab simulation'
              : 'External API quota limit / offline mode'}
          </p>
        </div>
      </div>

      {/* Field Core Web Vitals */}
      {cwv && (
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A]/80 border border-slate-200 dark:border-slate-800/80 shadow-sm">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Core Web Vitals (Real-World Chrome Field Data)
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aggregated 75th percentile user experience measurements from Google CrUX
              </p>
            </div>
            <span className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400 font-bold">FIELD DATA</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {cwv.lcp && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Largest Contentful Paint (LCP)</div>
                <div className="text-lg font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                  {(cwv.lcp.value / 1000).toFixed(2)}s
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 capitalize">
                  Status: {cwv.lcp.category.toLowerCase()}
                </div>
              </div>
            )}
            {cwv.fcp && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">First Contentful Paint (FCP)</div>
                <div className="text-lg font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                  {(cwv.fcp.value / 1000).toFixed(2)}s
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 capitalize">
                  Status: {cwv.fcp.category.toLowerCase()}
                </div>
              </div>
            )}
            {cwv.cls && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Cumulative Layout Shift (CLS)</div>
                <div className="text-lg font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                  {cwv.cls.value.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 capitalize">
                  Status: {cwv.cls.category.toLowerCase()}
                </div>
              </div>
            )}
            {cwv.inp && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Interaction to Next Paint (INP)</div>
                <div className="text-lg font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                  {cwv.inp.value}ms
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 capitalize">
                  Status: {cwv.inp.category.toLowerCase()}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Lab Metrics */}
      {lab && (
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A]/80 border border-slate-200 dark:border-slate-800/80 shadow-sm">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Lighthouse Diagnostic Lab Metrics
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Simulated lab execution on a simulated mobile device network connection
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 font-bold">LAB DATA</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Speed Index</span>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                {lab.speedIndexMs ? `${(lab.speedIndexMs / 1000).toFixed(2)}s` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Total Blocking Time</span>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                {lab.totalBlockingTimeMs !== undefined ? `${lab.totalBlockingTimeMs}ms` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">First Contentful Paint</span>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                {lab.firstContentfulPaintMs ? `${(lab.firstContentfulPaintMs / 1000).toFixed(2)}s` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Largest Contentful Paint</span>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                {lab.largestContentfulPaintMs ? `${(lab.largestContentfulPaintMs / 1000).toFixed(2)}s` : '—'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notice if PageSpeed was degraded */}
      {!performance.available && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
          <Info className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
          <p>
            {performance.note ||
              'PageSpeed Insights API did not provide lab scores for this run. Technical SEO, meta tags, heading hierarchies, images, broken links, and TTFB server diagnostics were verified directly.'}
          </p>
        </div>
      )}
    </div>
  );
}
