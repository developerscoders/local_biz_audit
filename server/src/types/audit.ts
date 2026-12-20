export type FindingCategory = 'seo' | 'performance' | 'security' | 'mobile' | 'links';
export type FindingStatus = 'pass' | 'warning' | 'fail' | 'not_checked';
export type FindingSeverity = 'low' | 'medium' | 'high';
export type FindingSource = 'html' | 'http' | 'pagespeed' | 'robots' | 'sitemap';

export interface AuditFinding {
  id: string;
  category: FindingCategory;
  label: string;
  status: FindingStatus;
  severity: FindingSeverity;
  evidence: string;
  recommendation: string;
  source: FindingSource;
  details?: Record<string, unknown> | null;
}

export interface RecommendationItem {
  id: string;
  category: FindingCategory;
  priority: 'high' | 'medium' | 'low';
  title: string;
  issue: string;
  whyItMatters: string;
  evidence: string;
  action: string;
  effort: 'Quick Fix' | 'Moderate' | 'Technical';
}

export interface CoreWebVitals {
  fcp?: { value: number; unit: string; category: string } | null;
  lcp?: { value: number; unit: string; category: string } | null;
  cls?: { value: number; unit: string; category: string } | null;
  inp?: { value: number; unit: string; category: string } | null;
  fid?: { value: number; unit: string; category: string } | null;
}

export interface PerformanceData {
  available: boolean;
  score?: number | null;
  strategy?: 'mobile' | 'desktop';
  source: 'pagespeed' | 'synthetic_estimate' | 'unavailable';
  coreWebVitals?: CoreWebVitals;
  labMetrics?: {
    firstContentfulPaintMs?: number;
    speedIndexMs?: number;
    largestContentfulPaintMs?: number;
    totalBlockingTimeMs?: number;
    cumulativeLayoutShift?: number;
  };
  note?: string;
}

export interface AuditReport {
  id: string;
  targetUrl: string;
  finalUrl: string;
  domain: string;
  timestamp: string;
  scanDurationMs: number;
  scores: {
    overall: number;
    seo: number;
    performance: number;
    securityMobile: number;
  };
  stats: {
    passed: number;
    warnings: number;
    failed: number;
    notChecked: number;
    total: number;
  };
  httpInfo: {
    statusCode: number;
    statusText: string;
    redirectCount: number;
    redirectChain: string[];
    responseTimeMs: number;
    isHttps: boolean;
    contentType: string;
    contentLength: number;
  };
  findings: AuditFinding[];
  recommendations: RecommendationItem[];
  performance: PerformanceData;
  outreachDraft: {
    subject: string;
    body: string;
  };
  limitations: string[];
}

export interface AuditRequest {
  url: string;
  includePerformance?: boolean;
  includeLinks?: boolean;
}
