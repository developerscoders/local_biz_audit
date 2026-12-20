import React, { useState } from 'react';
import { RecommendationItem } from '../types/audit.js';
import { AlertCircle, Zap, ShieldAlert } from 'lucide-react';

interface RecommendationListProps {
  recommendations: RecommendationItem[];
}

export function RecommendationList({ recommendations }: RecommendationListProps) {
  const [filterPriority, setFilterPriority] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const filtered = recommendations.filter((r) => {
    if (filterPriority === 'all') return true;
    return r.priority === filterPriority;
  });

  const highCount = recommendations.filter((r) => r.priority === 'high').length;
  const mediumCount = recommendations.filter((r) => r.priority === 'medium').length;
  const lowCount = recommendations.filter((r) => r.priority === 'low').length;

  return (
    <div className="space-y-4">
      {/* Priority Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setFilterPriority('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              filterPriority === 'all'
                ? 'bg-white dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 shadow-sm border border-slate-200 dark:border-cyan-500/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Action Items ({recommendations.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterPriority('high')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              filterPriority === 'high'
                ? 'bg-white dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 shadow-sm border border-slate-200 dark:border-rose-500/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            High Priority ({highCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterPriority('medium')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              filterPriority === 'medium'
                ? 'bg-white dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 shadow-sm border border-slate-200 dark:border-amber-500/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Medium Priority ({mediumCount})
          </button>
          {lowCount > 0 && (
            <button
              type="button"
              onClick={() => setFilterPriority('low')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filterPriority === 'low'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Refinements ({lowCount})
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          Sorted by potential search & speed impact
        </div>
      </div>

      {/* Action Items List */}
      <div className="space-y-3">
        {filtered.map((item) => {
          const priorityStyles = {
            high: {
              badge: 'text-rose-600 dark:text-rose-400 font-semibold',
              label: 'High Priority',
              icon: <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />,
            },
            medium: {
              badge: 'text-amber-600 dark:text-amber-400 font-semibold',
              label: 'Medium Priority',
              icon: <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />,
            },
            low: {
              badge: 'text-slate-600 dark:text-slate-400 font-medium',
              label: 'Refinement',
              icon: <Zap className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />,
            },
          }[item.priority];

          return (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-white dark:bg-[#0F172A]/80 border border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition-colors shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                <div className="flex items-center gap-2">
                  {priorityStyles.icon}
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h4>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span className={priorityStyles.badge}>{priorityStyles.label}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                  <span className="text-slate-700 dark:text-slate-300 font-mono text-[11px]">{item.effort}</span>
                </div>
              </div>

              {/* Rationale & Observation */}
              <div className="mt-2 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed">
                <div>
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Why It Matters: </span>
                  {item.whyItMatters}
                </div>
                <div>
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Verified Evidence: </span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">{item.evidence}</span>
                </div>
              </div>

              {/* Action Plan */}
              <div className="mt-3 p-3 rounded-lg bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-500/20 text-xs text-cyan-950 dark:text-cyan-200 leading-relaxed">
                <span className="font-bold text-cyan-800 dark:text-cyan-400">Remediation Action: </span>
                {item.action}
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-8 text-center text-slate-500 text-sm rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
            No action items in this priority category.
          </div>
        )}
      </div>
    </div>
  );
}
