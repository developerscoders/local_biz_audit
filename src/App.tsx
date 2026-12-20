import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { useTheme } from './hooks/useTheme.js';
import { useAudit } from './hooks/useAudit.js';
import { AuthProvider } from './context/AuthContext.js';
import { Navbar } from './components/Navbar.js';
import { Footer } from './components/Footer.js';
import { AuditProgressModal } from './components/AuditProgressModal.js';
import { OutreachHelperModal } from './components/OutreachHelperModal.js';
import { OrderAuditModal } from './components/OrderAuditModal.js';
import { HomePage } from './pages/HomePage.js';
import { AuditPage } from './pages/AuditPage.js';
import { SampleReportPage } from './pages/SampleReportPage.js';
import { FeaturesPage } from './pages/FeaturesPage.js';
import { HowItWorksPage } from './pages/HowItWorksPage.js';
import { PricingPage } from './pages/PricingPage.js';
import { FaqPage } from './pages/FaqPage.js';
import { HistoryPage } from './pages/HistoryPage.js';
import { AlertCircle, X, ShieldAlert } from 'lucide-react';
import { AuditReport } from './types/audit.js';

function AppContent() {
  const { theme, toggleTheme } = useTheme();
  const {
    report,
    isLoading,
    scanStage,
    error,
    errorCode,
    runAudit,
    abortAudit,
    clearReport,
  } = useAudit();

  const [activeReport, setActiveReport] = useState<AuditReport | null>(null);
  const [outreachModalOpen, setOutreachModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('Introductory Deep Audit (₹399)');
  const [modalReport, setModalReport] = useState<AuditReport | null>(null);

  // Sync active report from scan hook
  React.useEffect(() => {
    if (report) {
      setActiveReport(report);
    }
  }, [report]);

  const handleAuditSubmit = (params: {
    url: string;
    includePerformance: boolean;
    includeLinks: boolean;
  }) => {
    runAudit(params);
  };

  const handleSelectPlan = (planName: string) => {
    setSelectedPlan(planName);
    setOrderModalOpen(true);
  };

  const handleOpenOutreach = (rep?: AuditReport) => {
    const target = rep || activeReport;
    if (target) {
      setModalReport(target);
      setOutreachModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#080D19] dark:text-[#F8FAFC] transition-colors duration-200 flex flex-col font-sans">
      {/* Navigation Bar */}
      <Navbar theme={theme} onToggleTheme={toggleTheme} />

      {/* Global Error Notification */}
      {error && (
        <div className="max-w-4xl mx-auto px-4 mt-6 w-full">
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 flex items-start justify-between gap-3 shadow-md">
            <div className="flex items-start gap-3">
              {errorCode === 'URL_BLOCKED' ? (
                <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-rose-900 dark:text-white">
                  {errorCode === 'URL_BLOCKED'
                    ? 'Security Policy Enforcement'
                    : 'Audit Could Not Be Completed'}
                </h4>
                <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">{error}</p>
              </div>
            </div>
            <button
              onClick={() => clearReport()}
              className="p-1 text-rose-500 hover:text-rose-800 dark:hover:text-white rounded-md cursor-pointer shrink-0"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Page Routing */}
      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                onAuditSubmit={handleAuditSubmit}
                onSelectPlan={handleSelectPlan}
                isLoading={isLoading}
              />
            }
          />
          <Route
            path="/audit"
            element={
              <AuditPage
                report={activeReport}
                isLoading={isLoading}
                onAuditSubmit={handleAuditSubmit}
                onNewScan={() => {
                  clearReport();
                  setActiveReport(null);
                }}
                onOpenOutreach={() => handleOpenOutreach()}
                onOpenOrder={() => {
                  setSelectedPlan('Introductory Deep Audit (₹399)');
                  setOrderModalOpen(true);
                }}
              />
            }
          />
          <Route
            path="/sample"
            element={
              <SampleReportPage
                onOpenOutreach={(rep) => handleOpenOutreach(rep)}
                onOpenOrder={() => {
                  setSelectedPlan('Introductory Deep Audit (₹399)');
                  setOrderModalOpen(true);
                }}
              />
            }
          />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route
            path="/pricing"
            element={
              <PricingPage
                onSelectPlan={handleSelectPlan}
                onAuditFree={() => {}}
              />
            }
          />
          <Route path="/faq" element={<FaqPage />} />
          <Route
            path="/history"
            element={
              <HistoryPage
                onLoadReport={(rep) => {
                  setActiveReport(rep);
                }}
              />
            }
          />
          <Route
            path="*"
            element={
              <HomePage
                onAuditSubmit={handleAuditSubmit}
                onSelectPlan={handleSelectPlan}
                isLoading={isLoading}
              />
            }
          />
        </Routes>
      </main>

      {/* Footer */}
      <Footer />

      {/* Audit In-Flight Progress Modal */}
      <AuditProgressModal
        isOpen={isLoading}
        stage={scanStage}
        onCancel={abortAudit}
      />

      {/* Client Outreach Pitch Modal */}
      {(modalReport || activeReport) && (
        <OutreachHelperModal
          isOpen={outreachModalOpen}
          onClose={() => setOutreachModalOpen(false)}
          report={modalReport || activeReport!}
        />
      )}

      {/* Manual Fulfillment Order Modal */}
      <OrderAuditModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        defaultPlan={selectedPlan}
        defaultUrl={activeReport ? activeReport.targetUrl : ''}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}
