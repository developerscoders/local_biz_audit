import crypto from 'node:crypto';
import { AuditReport, AuditFinding, RecommendationItem, PerformanceData } from '../types/audit.js';
import { SafeFetchResult } from './safeFetch.js';

export function buildAuditReport(params: {
  targetUrl: string;
  fetchResult: SafeFetchResult;
  findings: AuditFinding[];
  recommendations: RecommendationItem[];
  performance: PerformanceData;
  scanDurationMs: number;
}): AuditReport {
  const { targetUrl, fetchResult, findings, recommendations, performance, scanDurationMs } = params;

  const parsedFinal = new URL(fetchResult.finalUrl);
  const domain = parsedFinal.hostname;

  // Calculate stats
  let passed = 0;
  let warnings = 0;
  let failed = 0;
  let notChecked = 0;

  for (const f of findings) {
    if (f.status === 'pass') passed++;
    else if (f.status === 'warning') warnings++;
    else if (f.status === 'fail') failed++;
    else if (f.status === 'not_checked') notChecked++;
  }

  // Calculate category scores (0-100)
  const calcCategoryScore = (category: string) => {
    const catFindings = findings.filter((f) => f.category === category && f.status !== 'not_checked');
    if (catFindings.length === 0) return 80;

    let points = 0;
    let maxPoints = 0;

    for (const f of catFindings) {
      const weight = f.severity === 'high' ? 3 : f.severity === 'medium' ? 2 : 1;
      maxPoints += weight * 10;
      if (f.status === 'pass') points += weight * 10;
      else if (f.status === 'warning') points += weight * 5;
      else if (f.status === 'fail') points += 0;
    }

    return maxPoints > 0 ? Math.round((points / maxPoints) * 100) : 100;
  };

  const seoScore = calcCategoryScore('seo');
  const secMobileScore = Math.round((calcCategoryScore('security') + calcCategoryScore('mobile')) / 2);

  let perfScore = 80;
  if (performance.available && typeof performance.score === 'number') {
    perfScore = performance.score;
  } else {
    perfScore = calcCategoryScore('performance');
  }

  const overallScore = Math.round(seoScore * 0.45 + perfScore * 0.30 + secMobileScore * 0.25);

  // Generate Personalized Outreach Draft
  const topIssues = recommendations.filter((r) => r.priority === 'high' || r.priority === 'medium').slice(0, 2);
  let issueBullets = '';
  if (topIssues.length > 0) {
    issueBullets = topIssues
      .map(
        (issue, idx) =>
          `${idx + 1}. ${issue.title}\n   ${issue.evidence}\n   Impact: ${issue.whyItMatters}`
      )
      .join('\n\n');
  } else {
    issueBullets = '1. Overall technical setup is solid; a few optimization opportunities exist for schema tags and mobile delivery.';
  }

  const outreachSubject = topIssues.length > 0
    ? `Quick observation regarding ${domain} website performance & SEO`
    : `Website technical review for ${domain}`;

  const outreachBody = `Hi there,

I recently ran a technical website audit on ${domain} and wanted to share a couple of key observations that may be affecting your search engine discovery and mobile visitor conversion:

${issueBullets}

These issues are typically straightforward to fix, but leaving them unresolved can lead to dropped search rankings and lost client inquiries.

I have assembled a comprehensive diagnostic report outlining each finding with step-by-step remediation details. Would you be open to me sending over the full report, or having a brief 10-minute call this week to review the priorities?

Best regards,
[Your Name]
LocalBiz Audit Consultant`;

  const reportId = crypto.randomUUID();

  return {
    id: reportId,
    targetUrl,
    finalUrl: fetchResult.finalUrl,
    domain,
    timestamp: new Date().toISOString(),
    scanDurationMs,
    scores: {
      overall: overallScore,
      seo: seoScore,
      performance: perfScore,
      securityMobile: secMobileScore,
    },
    stats: {
      passed,
      warnings,
      failed,
      notChecked,
      total: findings.length,
    },
    httpInfo: {
      statusCode: fetchResult.statusCode,
      statusText: fetchResult.statusText,
      redirectCount: fetchResult.redirectCount,
      redirectChain: fetchResult.redirectChain,
      responseTimeMs: fetchResult.responseTimeMs,
      isHttps: parsedFinal.protocol === 'https:',
      contentType: fetchResult.headers['content-type'] || 'text/html',
      contentLength: fetchResult.contentLength,
    },
    findings,
    recommendations,
    performance,
    outreachDraft: {
      subject: outreachSubject,
      body: outreachBody,
    },
    limitations: [
      'Audit inspected the initial public HTML document, HTTP headers, robots.txt, XML sitemap, and sample internal links.',
      'Content rendered exclusively through client-side JavaScript execution or behind user authentication was not analyzed.',
      'Core Web Vitals metrics are retrieved from Google PageSpeed Insights; field data requires sufficient Chrome User Experience (CrUX) traffic volume.',
      'Results represent technical conditions at the exact timestamp of scan and do not guarantee specific Google search rankings or revenue outcomes.',
    ],
  };
}
