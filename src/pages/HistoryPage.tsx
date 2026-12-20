import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { fetchUserAudits, deleteSavedAudit, SavedAuditSummary } from '../services/savedAudits.js';
import { AuditReport } from '../types/audit.js';
import {
  Bookmark,
  ExternalLink,
  Trash2,
  Loader2,
  LogIn,
  Search,
  CheckCircle2,
  Calendar,
  ArrowRight,
} from 'lucide-react';

interface HistoryPageProps {
  onLoadReport: (report: AuditReport) => void;
}

export function HistoryPage({ onLoadReport }: HistoryPageProps) {
  const { user, loading: authLoading, signInWithGoogle } = useAuth();
  const [audits, setAudits] = useState<SavedAuditSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      setLoading(true);
      fetchUserAudits(user.uid)
        .then((data) => {
          setAudits(data);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(id);
    try {
      await deleteSavedAudit(id);
      setAudits((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      console.error('Failed to delete audit:', err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenAudit = (audit: SavedAuditSummary) => {
    onLoadReport(audit.report);
    navigate('/audit');
  };

  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <Loader2 className="w-8 h-8 text-cyan-600 dark:text-cyan-400 animate-spin" />
        <p className="text-xs text-slate-500">Checking authentication...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 text-center bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-md space-y-5">
        <div className="w-12 h-12 mx-auto rounded-full bg-cyan-100 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
          <Bookmark className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Sign In to View Saved Audits
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Connect your Google account with Firebase to securely save audit reports, track website health over time, and revisit client findings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => signInWithGoogle()}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer shadow-md transition-colors"
        >
          <LogIn className="w-4 h-4" />
          <span>Sign In with Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Bookmark className="w-7 h-7 text-cyan-600 dark:text-cyan-400" />
            <span>Saved Audit Reports</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Persisted in Firestore for {user.displayName || user.email}
          </p>
        </div>

        <button
          onClick={() => navigate('/audit')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-sm cursor-pointer whitespace-nowrap"
        >
          <Search className="w-3.5 h-3.5" />
          <span>New Audit</span>
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Loader2 className="w-8 h-8 text-cyan-600 dark:text-cyan-400 animate-spin" />
          <p className="text-xs text-slate-500">Retrieving saved audits from Firebase Firestore...</p>
        </div>
      ) : audits.length === 0 ? (
        <div className="text-center py-16 p-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <p className="text-slate-500 text-sm">You haven't saved any audit reports yet.</p>
          <button
            onClick={() => navigate('/audit')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
          >
            <span>Scan Your First Website</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {audits.map((item) => (
            <div
              key={item.id}
              onClick={() => handleOpenAudit(item)}
              className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-cyan-500 dark:hover:border-cyan-500/50 shadow-sm transition-all cursor-pointer space-y-3 group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors break-all">
                    {item.domain}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300 font-mono font-bold text-sm">
                    {item.overallScore}<span className="text-[10px] font-normal text-slate-400">/100</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleDelete(item.id, e)}
                    disabled={deletingId === item.id}
                    aria-label="Delete audit"
                    className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {deletingId === item.id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Score Badges */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
                <div>
                  <span className="block text-[10px] text-slate-400">SEO</span>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">{item.seoScore}/100</strong>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">Speed</span>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">{item.performanceScore}/100</strong>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">Security</span>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">{item.securityMobileScore}/100</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
