import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { AuditFinding } from '../types/audit.js';

interface FindingCardProps {
  finding: AuditFinding;
}

export function FindingCard({ finding }: FindingCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const statusConfig = {
    pass: {
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      label: 'Passed',
      textColor: 'text-emerald-600 dark:text-emerald-400',
    },
    warning: {
      icon: <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      label: 'Warning',
      textColor: 'text-amber-600 dark:text-amber-400',
    },
    fail: {
      icon: <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
      label: 'Action Needed',
      textColor: 'text-rose-600 dark:text-rose-400',
    },
    not_checked: {
      icon: <HelpCircle className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
      label: 'Not Checked',
      textColor: 'text-slate-500 dark:text-slate-400',
    },
  }[finding.status];

  const hasDetails = finding.details && Object.keys(finding.details).length > 0;

  return (
    <div className="rounded-xl bg-white dark:bg-[#0F172A]/70 border border-slate-200 dark:border-slate-800/80 p-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          {statusConfig.icon}
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
            {finding.label}
          </h4>
        </div>

        {/* Clean unboxed metadata with dot separators */}
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
          <span className={statusConfig.textColor}>{statusConfig.label}</span>
          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
          <span className="capitalize">{finding.category}</span>
          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
          <span className="uppercase text-[10px] tracking-wider font-mono">{finding.source}</span>
        </div>
      </div>

      {/* Observation / Evidence */}
      <div className="mt-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        <span className="font-semibold text-slate-500 dark:text-slate-400">Observation: </span>
        {finding.evidence}
      </div>

      {/* Recommended Fix */}
      {finding.recommendation && (
        <div className="mt-2.5 text-xs text-cyan-900 dark:text-cyan-300/90 leading-relaxed bg-cyan-50 dark:bg-cyan-950/20 p-2.5 rounded-lg border border-cyan-200 dark:border-cyan-500/10">
          <span className="font-semibold text-cyan-700 dark:text-cyan-400">Recommended Fix: </span>
          {finding.recommendation}
        </div>
      )}

      {/* Expandable Technical Evidence */}
      {hasDetails && (
        <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <span>{isExpanded ? 'Hide Raw Details' : 'View Raw Details'}</span>
            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {isExpanded && (
            <pre className="mt-2 p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto border border-slate-800">
              {JSON.stringify(finding.details, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
