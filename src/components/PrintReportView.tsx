import React from 'react';
import { AuditReport } from '../types/audit.js';

interface PrintReportViewProps {
  report: AuditReport;
}

export function PrintReportView({ report }: PrintReportViewProps) {
  return (
    <div className="hidden print:block bg-white text-slate-900 p-8 max-w-4xl mx-auto font-sans">
      {/* Print Header */}
      <div className="border-b-2 border-slate-900 pb-4 mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-950">
            LOCALBIZ AUDIT
          </h1>
          <p className="text-xs text-slate-600 font-medium">
            Website SEO & Technical Performance Intelligence Report
          </p>
        </div>
        <div className="text-right text-xs text-slate-600 font-mono">
          <div>Report ID: {report.id.slice(0, 8)}</div>
          <div>Scanned: {new Date(report.timestamp).toLocaleString()}</div>
        </div>
      </div>

      {/* Scanned Target Information */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-100 border border-slate-300 text-xs mb-6 break-inside-avoid">
        <div>
          <span className="text-slate-500 font-semibold block">Target URL</span>
          <span className="font-mono font-bold text-slate-900 break-all">{report.targetUrl}</span>
        </div>
        <div>
          <span className="text-slate-500 font-semibold block">Resolved URL</span>
          <span className="font-mono font-bold text-slate-900 break-all">{report.finalUrl}</span>
        </div>
        <div>
          <span className="text-slate-500 font-semibold block">Server Latency</span>
          <span className="font-mono font-bold text-slate-900">{report.httpInfo.responseTimeMs}ms</span>
        </div>
        <div>
          <span className="text-slate-500 font-semibold block">HTTPS Secured</span>
          <span className="font-mono font-bold text-slate-900">{report.httpInfo.isHttps ? 'Yes (Encrypted)' : 'No (Insecure HTTP)'}</span>
        </div>
      </div>

      {/* Scores Grid */}
      <div className="grid grid-cols-4 gap-4 mb-6 text-center break-inside-avoid">
        <div className="p-4 rounded-lg border-2 border-slate-900 bg-slate-50">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">Overall Health</span>
          <span className="text-3xl font-black font-mono text-slate-950 tabular-nums">{report.scores.overall}</span>
          <span className="text-[10px] text-slate-500 block">/100</span>
        </div>
        <div className="p-4 rounded-lg border border-slate-300 bg-white">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">Technical SEO</span>
          <span className="text-3xl font-black font-mono text-slate-900 tabular-nums">{report.scores.seo}</span>
          <span className="text-[10px] text-slate-500 block">/100</span>
        </div>
        <div className="p-4 rounded-lg border border-slate-300 bg-white">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">Performance</span>
          <span className="text-3xl font-black font-mono text-slate-900 tabular-nums">{report.scores.performance}</span>
          <span className="text-[10px] text-slate-500 block">/100</span>
        </div>
        <div className="p-4 rounded-lg border border-slate-300 bg-white">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">Security & Mobile</span>
          <span className="text-3xl font-black font-mono text-slate-900 tabular-nums">{report.scores.securityMobile}</span>
          <span className="text-[10px] text-slate-500 block">/100</span>
        </div>
      </div>

      {/* Summary Statistics */}
      <div className="flex justify-between items-center px-4 py-2 bg-slate-100 rounded border border-slate-300 text-xs font-medium text-slate-700 mb-6">
        <span>Passed Checks: {report.stats.passed}</span>
        <span>Warnings Requiring Review: {report.stats.warnings}</span>
        <span>Action Needed: {report.stats.failed}</span>
        <span>Total Evaluated: {report.stats.total}</span>
      </div>

      {/* Prioritized Recommendations */}
      <div className="mb-8 break-inside-avoid">
        <h2 className="text-base font-bold text-slate-950 border-b border-slate-300 pb-2 mb-3">
          1. Prioritized Remediation Action Plan
        </h2>
        <div className="space-y-3">
          {report.recommendations.map((rec, i) => (
            <div key={rec.id} className="p-3 rounded border border-slate-300 bg-slate-50 text-xs break-inside-avoid">
              <div className="flex justify-between items-center mb-1">
                <span className="font-bold text-slate-900">
                  {i + 1}. {rec.title}
                </span>
                <span className="uppercase font-mono text-[10px] font-bold px-2 py-0.5 bg-slate-200 rounded">
                  {rec.priority} Priority · {rec.effort}
                </span>
              </div>
              <p className="text-slate-700 mb-1">
                <span className="font-semibold">Observation: </span>{rec.evidence}
              </p>
              <p className="text-slate-900 font-semibold bg-white p-2 rounded border border-slate-200">
                Action: {rec.action}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Technical Findings */}
      <div className="mb-8">
        <h2 className="text-base font-bold text-slate-950 border-b border-slate-300 pb-2 mb-3">
          2. Complete Technical Verification Checklist
        </h2>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-400 font-bold text-slate-800">
              <th className="py-2 pr-2">Check Name</th>
              <th className="py-2 px-2">Category</th>
              <th className="py-2 px-2">Status</th>
              <th className="py-2 pl-2">Verified Observation</th>
            </tr>
          </thead>
          <tbody>
            {report.findings.map((f) => (
              <tr key={f.id} className="border-b border-slate-200 break-inside-avoid">
                <td className="py-2 pr-2 font-semibold text-slate-900">{f.label}</td>
                <td className="py-2 px-2 capitalize text-slate-600">{f.category}</td>
                <td className="py-2 px-2 font-bold font-mono text-[11px]">
                  {f.status === 'pass' && <span className="text-emerald-700">PASS</span>}
                  {f.status === 'warning' && <span className="text-amber-700">WARN</span>}
                  {f.status === 'fail' && <span className="text-rose-700">ACTION</span>}
                  {f.status === 'not_checked' && <span className="text-slate-500">N/A</span>}
                </td>
                <td className="py-2 pl-2 text-slate-700">{f.evidence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Limitations and Disclaimer */}
      <div className="pt-4 border-t border-slate-300 text-[10px] text-slate-500 space-y-1 break-inside-avoid">
        <div className="font-bold uppercase text-slate-600">Scan Scope & Limitations</div>
        {report.limitations.map((lim, idx) => (
          <p key={idx}>· {lim}</p>
        ))}
      </div>
    </div>
  );
}
