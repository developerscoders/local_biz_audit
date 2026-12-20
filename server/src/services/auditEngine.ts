import { AuditReport, AuditRequest } from '../types/audit.js';
import { validateTargetUrl } from './urlValidation.js';
import { safeFetch } from './safeFetch.js';
import { scanHtml } from './pageScanner.js';
import { checkRobotsTxt } from './robotsChecker.js';
import { checkSitemap } from './sitemapChecker.js';
import { checkSampleLinks } from './linkChecker.js';
import { fetchPageSpeedInsights } from './pageSpeed.js';
import { normalizeFindings } from './findingsNormalizer.js';
import { generateRecommendations } from './recommendationEngine.js';
import { buildAuditReport } from './reportBuilder.js';

export async function runAudit(request: AuditRequest): Promise<AuditReport> {
  const startTime = Date.now();

  // 1. Validate URL & check SSRF safety
  const validation = await validateTargetUrl(request.url);
  if (!validation.isValid || !validation.normalizedUrl) {
    const error = new Error(validation.error || 'Invalid or forbidden target URL');
    (error as any).code = validation.code || 'INVALID_URL';
    throw error;
  }

  const targetUrl = validation.normalizedUrl;

  // 2. Fetch primary page HTML safely
  const fetchResult = await safeFetch(targetUrl, {
    timeoutMs: 9000,
    expectedContentType: 'html',
    maxSizeBytes: 4 * 1024 * 1024,
  });

  // 3. Scan HTML document
  const scanResults = scanHtml(fetchResult, targetUrl);

  // 4. Parallel background checks: robots.txt & PageSpeed
  const robotsPromise = checkRobotsTxt(fetchResult.finalUrl).catch((err) => ({
    checked: true,
    exists: false,
    url: `${new URL(fetchResult.finalUrl).origin}/robots.txt`,
    hasRootDisallow: false,
    declaredSitemaps: [],
    rulesCount: 0,
    error: err instanceof Error ? err.message : String(err),
  }));

  const perfPromise = (request.includePerformance !== false)
    ? fetchPageSpeedInsights(fetchResult.finalUrl, 'mobile').catch((err) => ({
        available: false,
        source: 'unavailable' as const,
        note: `PageSpeed Insights request failed: ${err instanceof Error ? err.message : 'Timeout'}`,
      }))
    : Promise.resolve({
        available: false,
        source: 'unavailable' as const,
        note: 'Performance check skipped by user request',
      });

  const [robots, performance] = await Promise.all([robotsPromise, perfPromise]);

  // 5. Sitemap check
  const sitemap = await checkSitemap(fetchResult.finalUrl, robots.declaredSitemaps).catch(() => ({
    checked: true,
    found: false,
    isIndex: false,
    itemCountEstimate: 0,
  }));

  // 6. Sample internal links check
  let linksSummary = {
    checkedCount: 0,
    brokenCount: 0,
    passedCount: 0,
    brokenLinks: [] as any[],
  };

  if (request.includeLinks !== false && scanResults.links.sampleInternalUrls.length > 0) {
    linksSummary = await checkSampleLinks(scanResults.links.sampleInternalUrls, 4).catch(() => ({
      checkedCount: 0,
      brokenCount: 0,
      passedCount: 0,
      brokenLinks: [],
    }));
  }

  // 7. Normalize all findings
  const findings = normalizeFindings({
    fetchResult,
    scan: scanResults,
    robots,
    sitemap,
    linksSummary,
    performance,
  });

  // 8. Generate prioritized recommendations
  const recommendations = generateRecommendations(findings);

  // 9. Build final report
  const scanDurationMs = Date.now() - startTime;
  const report = buildAuditReport({
    targetUrl,
    fetchResult,
    findings,
    recommendations,
    performance,
    scanDurationMs,
  });

  return report;
}
