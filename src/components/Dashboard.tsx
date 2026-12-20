import React, { useState } from 'react';
import { AuditReport } from '../types/audit.js';
import { ScoreRing } from './ScoreRing.js';
import { FindingCard } from './FindingCard.js';
import { RecommendationList } from './RecommendationList.js';
import { PerformanceSection } from './PerformanceSection.js';
import { useAuth } from '../context/AuthContext.js';
import { saveAuditToFirestore } from '../services/savedAudits.js';
import {
  Printer,
  Mail,
  Sparkles,
  ArrowLeft,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Bookmark,
  Check,
  Loader2,
} from 'lucide-react';

interface DashboardProps {
  report: AuditReport;
  onNewScan: () => void;
  onOpenOutreach: () => void;
  onOpenOrder: () => void;
}

export function Dashboard({
  report,
  onNewScan,
  onOpenOutreach,
  onOpenOrder,
}: DashboardProps) {
  const { user, signInWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState<'recommendations' | 'findings' | 'performance' | 'http'>('recommendations');
  const [statusFilter, setStatusFilter] = useState<'all' | 'fail' | 'warning' | 'pass'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'seo' | 'performance' | 'security' | 'mobile' | 'links'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [savingAudit, setSavingAudit] = useState(false);
  const [auditSaved, setAuditSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handlePrint = () => {
    window.print();
  };

  const handleSaveToAccount = async () => {
    if (!user) {
      try {
        await signInWithGoogle();
      } catch {
        return;
      }
    }
    if (!user) return;

    setSavingAudit(true);
    setSaveError(null);
    try {
      await saveAuditToFirestore(report, user.uid);
      setAuditSaved(true);
      setTimeout(() => setAuditSaved(false), 3500);
    } catch (err: unknown) {
      setSaveError('Failed to save audit to Firebase.');
    } finally {
      setSavingAudit(false);
    }
  };

  const filteredFindings = report.findings.filter((f) => {
    if (statusFilter !== 'all' && f.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchLabel = f.label.toLowerCase().includes(q);
      const matchEvidence = f.evidence.toLowerCase().includes(q);
      const matchRec = f.recommendation.toLowerCase().includes(q);
      if (!matchLabel && !matchEvidence && !matchRec) return false;
    }
    return true;
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 print:hidden">
      {/* Sample Banner if viewing illustrative report */}
      {report.isSample && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 font-mono text-[11px] px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-700/50">
              Sample Report
            </span>
            <span>This is an illustrative sample report demonstrating all LocalBiz Audit features.</span>
          </div>
          <button
            onClick={onNewScan}
            className="text-amber-800 dark:text-amber-400 hover:underline font-semibold cursor-pointer shrink-0"
          >
            Run Audit on Your Website
          </button>
        </div>
      )}

      {/* Top Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-2xl bg-white dark:bg-[#0F172A]/90 border border-slate-200 dark:border-slate-800/80 shadow-md dark:shadow-xl">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <button
              onClick={onNewScan}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to New Scan</span>
            </button>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {report.domain}
            </h1>
            <a
              href={report.finalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1 font-mono"
            >
              <span>Visit Target</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1 font-medium">
            <span>HTTP {report.httpInfo.statusCode} {report.httpInfo.statusText}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span>{report.httpInfo.responseTimeMs}ms TTFB</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span>{report.httpInfo.isHttps ? 'HTTPS SSL Valid' : 'Insecure HTTP'}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span>Scanned {new Date(report.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Save to Firebase */}
          <button
            type="button"
            onClick={handleSaveToAccount}
            disabled={savingAudit || auditSaved}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              auditSaved
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-600'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800/80 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700'
            }`}
          >
            {savingAudit ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : auditSaved ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Bookmark className="w-3.5 h-3.5" />
            )}
            <span>{auditSaved ? 'Saved to Account' : user ? 'Save to Account' : 'Sign In to Save'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg border border-slate-300 dark:border-slate-700 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>

          <button
            type="button"
            onClick={onOpenOutreach}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-cyan-800 dark:text-cyan-300 bg-cyan-100 dark:bg-cyan-950/60 hover:bg-cyan-200 dark:hover:bg-cyan-900/60 rounded-lg border border-cyan-300 dark:border-cyan-500/40 transition-colors cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Outreach Pitch</span>
          </button>

          <button
            type="button"
            onClick={onOpenOrder}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-500 hover:bg-cyan-400 dark:bg-gradient-to-r dark:from-cyan-400 dark:to-cyan-300 rounded-lg transition-colors cursor-pointer shadow-md"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Order Deep Audit (₹399)</span>
          </button>
        </div>
      </div>

      {saveError && (
        <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
          {saveError}
        </div>
      )}

      {/* Score Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm flex flex-col items-center justify-center">
          <ScoreRing score={report.scores.overall} label="Overall Health" sublabel="Combined weighted score" />
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm flex flex-col items-center justify-center">
          <ScoreRing score={report.scores.seo} label="Technical SEO" sublabel="Titles, tags, hierarchy & sitemap" />
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm flex flex-col items-center justify-center">
          <ScoreRing score={report.scores.performance} label="Speed & Vitals" sublabel="Lighthouse & server TTFB" />
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0F172A]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm flex flex-col items-center justify-center">
          <ScoreRing score={report.scores.securityMobile} label="Security & Mobile" sublabel="HTTPS, viewport & headers" />
        </div>
      </div>

      {/* Stats Counter Bar */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-slate-700 dark:text-slate-300">
              <strong className="font-mono text-slate-900 dark:text-white tabular-nums">{report.stats.passed}</strong> Checks Passed
            </span>
          </div>

          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="text-slate-700 dark:text-slate-300">
              <strong className="font-mono text-slate-900 dark:text-white tabular-nums">{report.stats.warnings}</strong> Need Review
            </span>
          </div>

          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span className="text-slate-700 dark:text-slate-300">
              <strong className="font-mono text-slate-900 dark:text-white tabular-nums">{report.stats.failed}</strong> Action Required
            </span>
          </div>
        </div>

        <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
          {report.stats.total} total signals audited in {report.scanDurationMs}ms
        </div>
      </div>

      {/* Main Section Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('recommendations')}
          className={`pb-3 px-3 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
            activeTab === 'recommendations'
              ? 'border-cyan-600 dark:border-cyan-400 text-cyan-700 dark:text-cyan-300'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Prioritized Action Plan ({report.recommendations.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('findings')}
          className={`pb-3 px-3 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
            activeTab === 'findings'
              ? 'border-cyan-600 dark:border-cyan-400 text-cyan-700 dark:text-cyan-300'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          All Technical Findings ({report.findings.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('performance')}
          className={`pb-3 px-3 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
            activeTab === 'performance'
              ? 'border-cyan-600 dark:border-cyan-400 text-cyan-700 dark:text-cyan-300'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          PageSpeed & Core Web Vitals
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('http')}
          className={`pb-3 px-3 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
            activeTab === 'http'
              ? 'border-cyan-600 dark:border-cyan-400 text-cyan-700 dark:text-cyan-300'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          HTTP & Network Telemetry
        </button>
      </div>

      {/* Tab 1: Recommendations */}
      {activeTab === 'recommendations' && (
        <RecommendationList recommendations={report.recommendations} />
      )}

      {/* Tab 2: Findings with Filters */}
      {activeTab === 'findings' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search findings (e.g. meta, canonical, h1)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer transition-colors ${
                  statusFilter === 'all'
                    ? 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('fail')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer transition-colors ${
                  statusFilter === 'fail'
                    ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Failures
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('warning')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer transition-colors ${
                  statusFilter === 'warning'
                    ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Warnings
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('pass')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer transition-colors ${
                  statusFilter === 'pass'
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Passes
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredFindings.map((finding) => (
              <FindingCard key={finding.id} finding={finding} />
            ))}
          </div>

          {filteredFindings.length === 0 && (
            <div className="p-8 text-center text-slate-500 text-xs rounded-xl border border-dashed border-slate-300 dark:border-slate-800">
              No technical findings match your current filter criteria.
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Performance */}
      {activeTab === 'performance' && (
        <PerformanceSection
          performance={report.performance}
          responseTimeMs={report.httpInfo.responseTimeMs}
        />
      )}

      {/* Tab 4: HTTP Telemetry */}
      {activeTab === 'http' && (
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A]/90 border border-slate-200 dark:border-slate-800/80 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            HTTP Connection & Redirect Diagnostics
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Initial Requested URL:</span>
              <span className="text-cyan-700 dark:text-cyan-300 break-all">{report.targetUrl}</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Final Resolved URL:</span>
              <span className="text-cyan-700 dark:text-cyan-300 break-all">{report.finalUrl}</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Redirect Hops:</span>
              <span className="text-slate-900 dark:text-white">{report.httpInfo.redirectCount}</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Content-Type:</span>
              <span className="text-slate-900 dark:text-white">{report.httpInfo.contentType}</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Payload Size:</span>
              <span className="text-slate-900 dark:text-white">{(report.httpInfo.contentLength / 1024).toFixed(1)} KB</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Audit Duration:</span>
              <span className="text-slate-900 dark:text-white">{report.scanDurationMs}ms</span>
            </div>
          </div>

          {report.httpInfo.redirectChain.length > 1 && (
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px] mb-1">Redirect Sequence:</span>
              <ol className="list-decimal list-inside space-y-1 text-slate-700 dark:text-slate-300">
                {report.httpInfo.redirectChain.map((step, idx) => (
                  <li key={idx} className="break-all">{step}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      {/* Scope and Disclaimer Box */}
      <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/60 text-[11px] text-slate-500 space-y-1">
        <span className="font-semibold text-slate-700 dark:text-slate-400 uppercase tracking-wider block">Scan Transparency Notice</span>
        {report.limitations.map((lim, i) => (
          <p key={i}>· {lim}</p>
        ))}
      </div>
    </div>
  );
}
