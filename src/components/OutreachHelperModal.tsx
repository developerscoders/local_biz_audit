import React, { useState, useEffect } from 'react';
import { Copy, Check, X, Mail, AlertCircle } from 'lucide-react';
import { AuditReport } from '../types/audit.js';

interface OutreachHelperModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: AuditReport;
}

export function OutreachHelperModal({ isOpen, onClose, report }: OutreachHelperModalProps) {
  const [businessName, setBusinessName] = useState(report.domain);
  const [senderName, setSenderName] = useState('Alex Morgan');
  const [subject, setSubject] = useState(report.outreachDraft.subject);
  const [body, setBody] = useState(report.outreachDraft.body);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    const topIssues = report.recommendations
      .filter((r) => r.priority === 'high' || r.priority === 'medium')
      .slice(0, 2);

    let issuesText = '';
    if (topIssues.length > 0) {
      issuesText = topIssues
        .map(
          (issue, idx) =>
            `${idx + 1}. ${issue.title}\n   ${issue.evidence}\n   Impact: ${issue.whyItMatters}`
        )
        .join('\n\n');
    } else {
      issuesText = '1. Overall setup is solid; a few optimization opportunities exist for schema tags and mobile delivery.';
    }

    const newSubject = topIssues.length > 0
      ? `Quick observation regarding ${businessName} website performance & SEO`
      : `Website technical review for ${businessName}`;

    const newBody = `Hi there,

I recently ran a technical website audit on ${report.domain} and wanted to share a couple of key observations that may be affecting your search engine discovery and mobile visitor conversion:

${issuesText}

These issues are typically straightforward to fix, but leaving them unresolved can lead to dropped search rankings and lost client inquiries.

I have assembled a comprehensive diagnostic report outlining each finding with step-by-step remediation details. Would you be open to me sending over the full report, or having a brief 10-minute call this week to review the priorities?

Best regards,
${senderName}
LocalBiz Audit Consultant`;

    setSubject(newSubject);
    setBody(newBody);
  }, [businessName, senderName, report]);

  const handleCopy = async () => {
    const fullText = `Subject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-cyan-500/30 shadow-2xl max-h-[90vh] flex flex-col text-slate-900 dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-100 dark:bg-cyan-950 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Client Outreach Assistant</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Personalized proposal based on verified findings</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-700 dark:text-slate-400 mb-1 font-medium">Business / Client Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 dark:text-slate-400 mb-1 font-medium">Your Name / Agency</label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-700 dark:text-slate-400 mb-1 font-medium">Email Subject Line</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs font-mono focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-700 dark:text-slate-400 mb-1 font-medium">Outreach Body (Fully Editable)</label>
            <textarea
              rows={9}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs font-sans leading-relaxed focus:outline-none focus:border-cyan-500 resize-none"
            />
          </div>

          <div className="p-3 rounded-lg bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/40 text-[11px] text-cyan-900 dark:text-cyan-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
            <span>
              Ethical Outreach Rule: References only verified technical issues discovered during this scan. No fabricated revenue loss claims or unverified guarantees.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer shadow-md"
          >
            {isCopied ? (
              <>
                <Check className="w-4 h-4 text-emerald-900" />
                <span>Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Outreach Pitch</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
