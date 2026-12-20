import { useState, useRef, useCallback } from 'react';
import { AuditReport } from '../types/audit.js';

export function useAudit() {
  const [report, setReport] = useState<AuditReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [scanStage, setScanStage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const abortAudit = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setScanStage('');
  }, []);

  const runAudit = useCallback(async (params: {
    url: string;
    includePerformance?: boolean;
    includeLinks?: boolean;
  }) => {
    // Cancel any in-flight scan
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError(null);
    setErrorCode(null);
    setScanStage('Validating website URL and SSRF network permissions...');

    // Progress stage simulation aligned with backend progress
    const timers: NodeJS.Timeout[] = [];
    timers.push(setTimeout(() => {
      setScanStage('Connecting to host & fetching initial HTML document...');
    }, 900));
    timers.push(setTimeout(() => {
      setScanStage('Inspecting SEO metadata, title, headings, and images...');
    }, 2000));
    timers.push(setTimeout(() => {
      setScanStage('Checking robots.txt, XML sitemap, and security headers...');
    }, 3400));
    if (params.includePerformance !== false) {
      timers.push(setTimeout(() => {
        setScanStage('Querying Google PageSpeed Insights & Core Web Vitals...');
      }, 5000));
    }

    try {
      const response = await fetch('/api/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
        signal: controller.signal,
      });

      timers.forEach(clearTimeout);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Audit request failed', {
          cause: data.code || 'AUDIT_FAILED',
        });
      }

      setReport(data);
      setIsLoading(false);
      setScanStage('');
      return data;
    } catch (err: unknown) {
      timers.forEach(clearTimeout);

      if (err instanceof Error && err.name === 'AbortError') {
        setIsLoading(false);
        setScanStage('');
        return;
      }

      const msg = err instanceof Error ? err.message : 'Failed to scan target website';
      const code = (err as any)?.cause || 'AUDIT_FAILED';

      setError(msg);
      setErrorCode(code);
      setIsLoading(false);
      setScanStage('');
    }
  }, []);

  const loadSampleReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setErrorCode(null);
    setScanStage('Loading sample audit report...');

    try {
      const res = await fetch('/api/sample-report');
      if (!res.ok) throw new Error('Could not load sample report');
      const data = await res.json();
      data.isSample = true;
      setReport(data);
      setIsLoading(false);
      setScanStage('');
    } catch {
      setError('Unable to load sample report.');
      setIsLoading(false);
      setScanStage('');
    }
  }, []);

  const clearReport = useCallback(() => {
    setReport(null);
    setError(null);
    setErrorCode(null);
  }, []);

  return {
    report,
    isLoading,
    scanStage,
    error,
    errorCode,
    runAudit,
    loadSampleReport,
    abortAudit,
    clearReport,
  };
}
