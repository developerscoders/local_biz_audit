import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dashboard } from '../components/Dashboard.js';
import { PrintReportView } from '../components/PrintReportView.js';
import { AuditReport } from '../types/audit.js';
import { Loader2 } from 'lucide-react';

interface SampleReportPageProps {
  onOpenOutreach: (report: AuditReport) => void;
  onOpenOrder: () => void;
}

export function SampleReportPage({ onOpenOutreach, onOpenOrder }: SampleReportPageProps) {
  const [sampleReport, setSampleReport] = useState<AuditReport | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/sample-report')
      .then((res) => res.json())
      .then((data) => {
        data.isSample = true;
        setSampleReport(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <Loader2 className="w-8 h-8 text-cyan-600 dark:text-cyan-400 animate-spin" />
        <p className="text-xs text-slate-500">Loading interactive sample report...</p>
      </div>
    );
  }

  if (!sampleReport) {
    return (
      <div className="text-center py-16 space-y-4">
        <p className="text-slate-500 text-sm">Could not load sample report.</p>
        <button
          onClick={() => navigate('/audit')}
          className="text-xs px-4 py-2 bg-cyan-500 text-slate-950 font-semibold rounded-lg"
        >
          Run Live Audit
        </button>
      </div>
    );
  }

  return (
    <div className="py-6">
      <Dashboard
        report={sampleReport}
        onNewScan={() => navigate('/audit')}
        onOpenOutreach={() => onOpenOutreach(sampleReport)}
        onOpenOrder={onOpenOrder}
      />
      <PrintReportView report={sampleReport} />
    </div>
  );
}
