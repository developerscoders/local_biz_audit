import { AuditFinding } from '../types/audit.js';
import { SafeFetchResult } from './safeFetch.js';
import { PageScanResults } from './pageScanner.js';
import { RobotsCheckResult } from './robotsChecker.js';
import { SitemapCheckResult } from './sitemapChecker.js';
import { LinkCheckSummary } from './linkChecker.js';
import { PerformanceData } from '../types/audit.js';

export function normalizeFindings(params: {
  fetchResult: SafeFetchResult;
  scan: PageScanResults;
  robots: RobotsCheckResult;
  sitemap: SitemapCheckResult;
  linksSummary: LinkCheckSummary;
  performance: PerformanceData;
}): AuditFinding[] {
  const { fetchResult, scan, robots, sitemap, linksSummary, performance } = params;
  const findings: AuditFinding[] = [];

  // 1. HTTP Status & Server Response
  if (fetchResult.statusCode === 200) {
    findings.push({
      id: 'http-status',
      category: 'seo',
      label: 'HTTP Status Code',
      status: 'pass',
      severity: 'low',
      evidence: `Server responded with HTTP 200 OK (${fetchResult.responseTimeMs}ms).`,
      recommendation: 'Ensure your server continues to return 200 OK without unneeded redirect hops.',
      source: 'http',
      details: { statusCode: 200, responseTimeMs: fetchResult.responseTimeMs },
    });
  } else {
    findings.push({
      id: 'http-status',
      category: 'seo',
      label: 'HTTP Status Code',
      status: 'fail',
      severity: 'high',
      evidence: `Server returned non-200 status code: HTTP ${fetchResult.statusCode} ${fetchResult.statusText}.`,
      recommendation: 'Investigate web server routing or CDN errors preventing direct 200 OK delivery.',
      source: 'http',
      details: { statusCode: fetchResult.statusCode },
    });
  }

  // 2. Redirect Chain
  if (fetchResult.redirectCount === 0) {
    findings.push({
      id: 'redirect-chain',
      category: 'seo',
      label: 'Redirect Efficiency',
      status: 'pass',
      severity: 'low',
      evidence: 'Direct URL resolution with 0 intermediate redirects.',
      recommendation: 'Maintain direct URL routing for faster crawler response time.',
      source: 'http',
    });
  } else if (fetchResult.redirectCount <= 2) {
    findings.push({
      id: 'redirect-chain',
      category: 'seo',
      label: 'Redirect Efficiency',
      status: 'warning',
      severity: 'medium',
      evidence: `${fetchResult.redirectCount} redirect(s) detected (${fetchResult.redirectChain.join(' -> ')}).`,
      recommendation: 'Update internal and external links directly to the canonical destination to conserve crawl budget and reduce latency.',
      source: 'http',
      details: { chain: fetchResult.redirectChain },
    });
  } else {
    findings.push({
      id: 'redirect-chain',
      category: 'seo',
      label: 'Redirect Efficiency',
      status: 'fail',
      severity: 'high',
      evidence: `Lengthy redirect chain detected: ${fetchResult.redirectCount} redirects (${fetchResult.redirectChain.join(' -> ')}).`,
      recommendation: 'Eliminate intermediate redirect steps immediately to prevent crawler abandonment and slow page loading.',
      source: 'http',
      details: { chain: fetchResult.redirectChain },
    });
  }

  // 3. Document Title
  if (!scan.title.exists) {
    findings.push({
      id: 'title-tag',
      category: 'seo',
      label: 'Document Title Tag',
      status: 'fail',
      severity: 'high',
      evidence: 'No <title> tag found in the document <head>.',
      recommendation: 'Add a descriptive <title> tag between 30 and 60 characters containing your primary business service and location.',
      source: 'html',
    });
  } else if (!scan.title.isOptimal) {
    const isTooShort = scan.title.length < 30;
    findings.push({
      id: 'title-tag',
      category: 'seo',
      label: 'Document Title Tag',
      status: 'warning',
      severity: 'medium',
      evidence: `Title found: "${scan.title.text}" (${scan.title.length} characters). ${isTooShort ? 'Too short (under 30 characters).' : 'Too long (exceeds 65 characters; risk of truncation in SERP snippets).' }`,
      recommendation: isTooShort
        ? 'Expand the title to 30–60 characters by adding key regional location and service value.'
        : 'Shorten the title to under 60 characters to prevent truncation on search engine result pages.',
      source: 'html',
      details: { length: scan.title.length, text: scan.title.text },
    });
  } else {
    findings.push({
      id: 'title-tag',
      category: 'seo',
      label: 'Document Title Tag',
      status: 'pass',
      severity: 'low',
      evidence: `Optimal title tag detected: "${scan.title.text}" (${scan.title.length} characters).`,
      recommendation: 'Keep title clear and aligned with your target search queries.',
      source: 'html',
      details: { length: scan.title.length, text: scan.title.text },
    });
  }

  // 4. Meta Description
  if (!scan.metaDescription.exists) {
    findings.push({
      id: 'meta-description',
      category: 'seo',
      label: 'Meta Description',
      status: 'fail',
      severity: 'high',
      evidence: 'No meta description tag (<meta name="description">) detected.',
      recommendation: 'Add a compelling meta description (120–160 characters) summarizing your value proposition and contact call to action.',
      source: 'html',
    });
  } else if (!scan.metaDescription.isOptimal) {
    const isShort = scan.metaDescription.length < 120;
    findings.push({
      id: 'meta-description',
      category: 'seo',
      label: 'Meta Description',
      status: 'warning',
      severity: 'medium',
      evidence: `Meta description detected (${scan.metaDescription.length} characters): "${scan.metaDescription.text}". Recommended length is 120–160 characters.`,
      recommendation: isShort
        ? 'Expand description to 120–160 characters to maximize search snippet real estate and improve click-through rates.'
        : 'Trim description to under 160 characters so Google and Bing do not cut off the end of your message.',
      source: 'html',
      details: { length: scan.metaDescription.length, text: scan.metaDescription.text },
    });
  } else {
    findings.push({
      id: 'meta-description',
      category: 'seo',
      label: 'Meta Description',
      status: 'pass',
      severity: 'low',
      evidence: `Well-crafted meta description found (${scan.metaDescription.length} characters): "${scan.metaDescription.text}".`,
      recommendation: 'Maintain meta descriptions matching user intent.',
      source: 'html',
      details: { length: scan.metaDescription.length },
    });
  }

  // 5. Canonical Tag
  if (!scan.canonical.exists) {
    findings.push({
      id: 'canonical-tag',
      category: 'seo',
      label: 'Canonical Link Tag',
      status: 'warning',
      severity: 'medium',
      evidence: 'No <link rel="canonical"> tag declared on this page.',
      recommendation: 'Add a self-referential canonical URL tag to prevent duplicate content issues across URL parameters, trailing slashes, and HTTP/HTTPS variations.',
      source: 'html',
    });
  } else {
    findings.push({
      id: 'canonical-tag',
      category: 'seo',
      label: 'Canonical Link Tag',
      status: 'pass',
      severity: 'low',
      evidence: `Canonical URL explicitly declared: "${scan.canonical.url}" (Self-referential: ${scan.canonical.isSelfReferential ? 'Yes' : 'Points to alternate URL'}).`,
      recommendation: 'Verify that canonical links consistently point to the preferred master index URL.',
      source: 'html',
      details: { url: scan.canonical.url },
    });
  }

  // 6. Robots Directives (noindex / nofollow)
  if (scan.robotsMeta.hasNoindex || scan.xRobotsHeader.hasNoindex) {
    findings.push({
      id: 'robots-noindex',
      category: 'seo',
      label: 'Indexability Directives',
      status: 'fail',
      severity: 'high',
      evidence: `Page explicitly directs search crawlers NOT to index it (${scan.robotsMeta.hasNoindex ? 'meta robots noindex' : ''}${scan.xRobotsHeader.hasNoindex ? ' X-Robots-Tag: noindex' : ''}).`,
      recommendation: 'Remove the "noindex" directive immediately if this page should be discoverable in Google, Bing, or Yahoo search results.',
      source: 'html',
      details: { robotsMeta: scan.robotsMeta.content, xRobots: scan.xRobotsHeader.content },
    });
  } else {
    findings.push({
      id: 'robots-noindex',
      category: 'seo',
      label: 'Indexability Directives',
      status: 'pass',
      severity: 'low',
      evidence: 'No blocking noindex directives detected in HTML or HTTP headers. Page is indexable.',
      recommendation: 'Keep index directives open for public landing pages.',
      source: 'html',
    });
  }

  // 7. Headings Hierarchy (H1)
  if (scan.headings.h1Count === 0) {
    findings.push({
      id: 'headings-h1',
      category: 'seo',
      label: 'H1 Primary Heading',
      status: 'fail',
      severity: 'high',
      evidence: 'No <h1> heading tag found in document structure.',
      recommendation: 'Add exactly one clear <h1> heading describing the primary topic or business offering of the page.',
      source: 'html',
    });
  } else if (scan.headings.h1Count > 1) {
    findings.push({
      id: 'headings-h1',
      category: 'seo',
      label: 'H1 Primary Heading',
      status: 'warning',
      severity: 'medium',
      evidence: `Found ${scan.headings.h1Count} multiple <h1> headings: ${scan.headings.h1Texts.map(t => `"${t}"`).join(', ')}.`,
      recommendation: 'Structure the page with a single primary <h1> heading for the main topic, using <h2> and <h3> for sub-sections.',
      source: 'html',
      details: { h1Texts: scan.headings.h1Texts },
    });
  } else {
    findings.push({
      id: 'headings-h1',
      category: 'seo',
      label: 'H1 Primary Heading',
      status: 'pass',
      severity: 'low',
      evidence: `Single, well-defined <h1> heading detected: "${scan.headings.h1Texts[0]}".`,
      recommendation: 'Maintain clear heading hierarchy (H1 -> H2 -> H3).',
      source: 'html',
      details: { h1Text: scan.headings.h1Texts[0] },
    });
  }

  // 8. Image Alt Attributes
  if (scan.images.total === 0) {
    findings.push({
      id: 'images-alt',
      category: 'seo',
      label: 'Image Alt Attributes',
      status: 'pass',
      severity: 'low',
      evidence: 'No <img> tags present on the page.',
      recommendation: 'When adding imagery, always include descriptive alt attributes.',
      source: 'html',
    });
  } else if (scan.images.missingAltCount > 0) {
    findings.push({
      id: 'images-alt',
      category: 'seo',
      label: 'Image Alt Attributes',
      status: 'fail',
      severity: 'medium',
      evidence: `${scan.images.missingAltCount} out of ${scan.images.total} images are completely missing the alt attribute. Sample: ${scan.images.sampleMissingAlt.slice(0, 3).join(', ')}`,
      recommendation: 'Add descriptive alt text to all informational images to boost search rankings and assist visually impaired users using screen readers.',
      source: 'html',
      details: { missing: scan.images.missingAltCount, total: scan.images.total },
    });
  } else {
    findings.push({
      id: 'images-alt',
      category: 'seo',
      label: 'Image Alt Attributes',
      status: 'pass',
      severity: 'low',
      evidence: `All ${scan.images.total} images have alt attributes specified.`,
      recommendation: 'Ensure alt descriptions remain accurate and contextually descriptive.',
      source: 'html',
    });
  }

  // 9. Mobile Viewport
  if (!scan.viewport.exists || !scan.viewport.isResponsive) {
    findings.push({
      id: 'mobile-viewport',
      category: 'mobile',
      label: 'Mobile Viewport Tag',
      status: 'fail',
      severity: 'high',
      evidence: 'Missing or misconfigured mobile viewport meta tag.',
      recommendation: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0"> to allow mobile browsers to render the layout properly.',
      source: 'html',
    });
  } else {
    findings.push({
      id: 'mobile-viewport',
      category: 'mobile',
      label: 'Mobile Viewport Tag',
      status: 'pass',
      severity: 'low',
      evidence: `Mobile viewport configured correctly: "${scan.viewport.content}".`,
      recommendation: 'Ensure mobile responsive breakpoints adapt fluidly to small screen widths.',
      source: 'html',
    });
  }

  // 10. OpenGraph & Social Sharing
  if (!scan.openGraph.hasTitle || !scan.openGraph.hasImage) {
    findings.push({
      id: 'opengraph-metadata',
      category: 'seo',
      label: 'OpenGraph Social Cards',
      status: 'warning',
      severity: 'medium',
      evidence: `Incomplete social share preview tags. Missing: ${[!scan.openGraph.hasTitle ? 'og:title' : '', !scan.openGraph.hasDescription ? 'og:description' : '', !scan.openGraph.hasImage ? 'og:image' : ''].filter(Boolean).join(', ')}.`,
      recommendation: 'Declare og:title, og:description, and og:image so sharing your link on LinkedIn, Facebook, Slack, and X produces an eye-catching card.',
      source: 'html',
    });
  } else {
    findings.push({
      id: 'opengraph-metadata',
      category: 'seo',
      label: 'OpenGraph Social Cards',
      status: 'pass',
      severity: 'low',
      evidence: `Full OpenGraph metadata present (Title: "${scan.openGraph.title}", Image: Yes).`,
      recommendation: 'Periodically test your link preview with the LinkedIn Post Inspector or Facebook Sharing Debugger.',
      source: 'html',
    });
  }

  // 11. Structured Data (Schema.org)
  if (!scan.structuredData.exists) {
    findings.push({
      id: 'structured-data',
      category: 'seo',
      label: 'Schema.org Structured Data',
      status: 'warning',
      severity: 'medium',
      evidence: 'No JSON-LD structured data (<script type="application/ld+json">) detected.',
      recommendation: 'Add Schema.org JSON-LD structured data (e.g., LocalBusiness, Organization, WebSite) to earn rich snippets and knowledge graph placement.',
      source: 'html',
    });
  } else {
    findings.push({
      id: 'structured-data',
      category: 'seo',
      label: 'Schema.org Structured Data',
      status: 'pass',
      severity: 'low',
      evidence: `Detected ${scan.structuredData.count} structured data block(s). Types: ${scan.structuredData.types.join(', ') || 'Schema object'}.`,
      recommendation: 'Validate your markup with Google’s Rich Results Test tool to guarantee eligibility for enhanced snippets.',
      source: 'html',
      details: { types: scan.structuredData.types },
    });
  }

  // 12. HTTPS & Protocol Security
  const isHttps = new URL(fetchResult.finalUrl).protocol === 'https:';
  if (!isHttps) {
    findings.push({
      id: 'https-security',
      category: 'security',
      label: 'HTTPS SSL/TLS Security',
      status: 'fail',
      severity: 'high',
      evidence: 'Website is served over unencrypted HTTP protocol.',
      recommendation: 'Migrate immediately to HTTPS with an SSL/TLS certificate and configure an HTTP-to-HTTPS 301 redirect.',
      source: 'http',
    });
  } else {
    findings.push({
      id: 'https-security',
      category: 'security',
      label: 'HTTPS SSL/TLS Security',
      status: 'pass',
      severity: 'low',
      evidence: 'Website is securely served over HTTPS.',
      recommendation: 'Maintain automatic certificate renewal and ensure HSTS headers are enabled.',
      source: 'http',
    });
  }

  // 13. Mixed Content
  if (scan.mixedContent.hasMixedContent) {
    findings.push({
      id: 'mixed-content',
      category: 'security',
      label: 'Mixed Content Signals',
      status: 'fail',
      severity: 'high',
      evidence: `Found ${scan.mixedContent.insecureResourceCount} insecure resource(s) loaded over plain HTTP on an HTTPS page. Sample: ${scan.mixedContent.sampleInsecureUrls.slice(0, 2).join(', ')}`,
      recommendation: 'Update all asset URLs (images, scripts, styles) to relative or https:// paths to prevent modern browsers from blocking them.',
      source: 'html',
      details: { insecureCount: scan.mixedContent.insecureResourceCount },
    });
  } else {
    findings.push({
      id: 'mixed-content',
      category: 'security',
      label: 'Mixed Content Signals',
      status: 'pass',
      severity: 'low',
      evidence: 'No insecure http:// asset requests detected on the page.',
      recommendation: 'Maintain protocol-relative or secure https:// asset references.',
      source: 'html',
    });
  }

  // 14. Security Headers
  const missingHeaders: string[] = [];
  if (!scan.securityHeaders.hsts) missingHeaders.push('Strict-Transport-Security');
  if (!scan.securityHeaders.xContentTypeOptions) missingHeaders.push('X-Content-Type-Options');
  if (!scan.securityHeaders.xFrameOptions && !scan.securityHeaders.contentSecurityPolicy) {
    missingHeaders.push('X-Frame-Options/CSP');
  }

  if (missingHeaders.length > 0) {
    findings.push({
      id: 'security-headers',
      category: 'security',
      label: 'HTTP Security Headers',
      status: 'warning',
      severity: 'medium',
      evidence: `Missing modern security response headers: ${missingHeaders.join(', ')}.`,
      recommendation: 'Configure your web server or CDN (Cloudflare, Nginx, Vercel) to deliver HSTS, X-Content-Type-Options: nosniff, and frame clickjacking protection.',
      source: 'http',
      details: { missing: missingHeaders },
    });
  } else {
    findings.push({
      id: 'security-headers',
      category: 'security',
      label: 'HTTP Security Headers',
      status: 'pass',
      severity: 'low',
      evidence: 'Key protective HTTP security headers (HSTS, nosniff, frame protection) detected.',
      recommendation: 'Continue enforcing strict server security headers.',
      source: 'http',
    });
  }

  // 15. robots.txt
  if (!robots.checked) {
    findings.push({
      id: 'robots-txt',
      category: 'seo',
      label: 'Robots.txt Availability',
      status: 'not_checked',
      severity: 'low',
      evidence: 'Robots.txt check was not executed.',
      recommendation: 'Verify robots.txt manually at /robots.txt.',
      source: 'robots',
    });
  } else if (!robots.exists) {
    findings.push({
      id: 'robots-txt',
      category: 'seo',
      label: 'Robots.txt Availability',
      status: 'warning',
      severity: 'low',
      evidence: `No valid robots.txt file found at ${robots.url} (returned ${robots.statusCode || 'unreachable'}).`,
      recommendation: 'Create a clean robots.txt at your domain root to guide search engine bots and point to your XML sitemap.',
      source: 'robots',
    });
  } else if (robots.hasRootDisallow) {
    findings.push({
      id: 'robots-txt',
      category: 'seo',
      label: 'Robots.txt Directives',
      status: 'fail',
      severity: 'high',
      evidence: `robots.txt contains a "Disallow: /" rule that may block all search engines from crawling the website!`,
      recommendation: 'Remove "Disallow: /" if this is a public website that you want search engines to crawl.',
      source: 'robots',
    });
  } else {
    findings.push({
      id: 'robots-txt',
      category: 'seo',
      label: 'Robots.txt Availability',
      status: 'pass',
      severity: 'low',
      evidence: `robots.txt exists at ${robots.url} with ${robots.rulesCount} directive rule(s).`,
      recommendation: 'Ensure your XML sitemap URL is declared inside robots.txt.',
      source: 'robots',
    });
  }

  // 16. XML Sitemap
  if (!sitemap.checked) {
    findings.push({
      id: 'sitemap-xml',
      category: 'seo',
      label: 'XML Sitemap Discovery',
      status: 'not_checked',
      severity: 'low',
      evidence: 'Sitemap check was omitted.',
      recommendation: 'Submit your sitemap directly to Google Search Console.',
      source: 'sitemap',
    });
  } else if (sitemap.found) {
    findings.push({
      id: 'sitemap-xml',
      category: 'seo',
      label: 'XML Sitemap Discovery',
      status: 'pass',
      severity: 'low',
      evidence: `XML Sitemap discovered at ${sitemap.url} (~${sitemap.itemCountEstimate} URL entries).`,
      recommendation: 'Ensure new pages and blog posts are automatically appended to your sitemap.',
      source: 'sitemap',
      details: { url: sitemap.url, count: sitemap.itemCountEstimate },
    });
  } else {
    findings.push({
      id: 'sitemap-xml',
      category: 'seo',
      label: 'XML Sitemap Discovery',
      status: 'warning',
      severity: 'medium',
      evidence: 'Could not automatically find an XML sitemap at /sitemap.xml or declared in robots.txt.',
      recommendation: 'Generate an XML sitemap and submit its URL directly to Google Search Console and Bing Webmaster Tools.',
      source: 'sitemap',
    });
  }

  // 17. Broken Internal Links
  if (linksSummary.checkedCount > 0) {
    if (linksSummary.brokenCount > 0) {
      findings.push({
        id: 'broken-links',
        category: 'links',
        label: 'Internal Broken Links',
        status: 'fail',
        severity: 'high',
        evidence: `Detected ${linksSummary.brokenCount} broken internal link(s) out of ${linksSummary.checkedCount} sampled: ${linksSummary.brokenLinks.map(b => `${b.url} (${b.reason})`).join(', ')}.`,
        recommendation: 'Update or remove broken link references immediately to prevent frustrating visitors and wasting search crawler budget.',
        source: 'html',
        details: { broken: linksSummary.brokenLinks },
      });
    } else {
      findings.push({
        id: 'broken-links',
        category: 'links',
        label: 'Internal Broken Links',
        status: 'pass',
        severity: 'low',
        evidence: `All ${linksSummary.checkedCount} sampled internal links resolved successfully without 404 errors.`,
        recommendation: 'Perform ongoing scans on newly published pages to keep internal links healthy.',
        source: 'html',
      });
    }
  }

  // 18. Server Response Latency (TTFB / Transfer)
  if (fetchResult.responseTimeMs < 600) {
    findings.push({
      id: 'server-latency',
      category: 'performance',
      label: 'Server Response Time',
      status: 'pass',
      severity: 'low',
      evidence: `Fast server response time: ${fetchResult.responseTimeMs}ms.`,
      recommendation: 'Maintain server caching and edge CDN distribution.',
      source: 'http',
      details: { responseTimeMs: fetchResult.responseTimeMs },
    });
  } else if (fetchResult.responseTimeMs < 1500) {
    findings.push({
      id: 'server-latency',
      category: 'performance',
      label: 'Server Response Time',
      status: 'warning',
      severity: 'medium',
      evidence: `Moderate server latency: ${fetchResult.responseTimeMs}ms. Google recommends under 600ms TTFB.`,
      recommendation: 'Enable page caching, server-side caching (FastCGI, Redis, or Varnish), or put an edge CDN in front of your origin.',
      source: 'http',
      details: { responseTimeMs: fetchResult.responseTimeMs },
    });
  } else {
    findings.push({
      id: 'server-latency',
      category: 'performance',
      label: 'Server Response Time',
      status: 'fail',
      severity: 'high',
      evidence: `Sluggish server response time: ${fetchResult.responseTimeMs}ms. Slower than 1.5 seconds.`,
      recommendation: 'Optimize backend queries, upgrade hosting plan, or implement full-page edge caching to avoid user drop-off.',
      source: 'http',
      details: { responseTimeMs: fetchResult.responseTimeMs },
    });
  }

  // 19. PageSpeed Insights (if available)
  if (performance.available && performance.score !== null && performance.score !== undefined) {
    if (performance.score >= 90) {
      findings.push({
        id: 'pagespeed-score',
        category: 'performance',
        label: 'Lighthouse Performance Score',
        status: 'pass',
        severity: 'low',
        evidence: `High Lighthouse Performance score: ${performance.score}/100 (${performance.strategy || 'mobile'}).`,
        recommendation: 'Continue keeping script payloads minimal and images optimized.',
        source: 'pagespeed',
        details: { score: performance.score, labMetrics: performance.labMetrics },
      });
    } else if (performance.score >= 50) {
      findings.push({
        id: 'pagespeed-score',
        category: 'performance',
        label: 'Lighthouse Performance Score',
        status: 'warning',
        severity: 'medium',
        evidence: `Lighthouse Performance score is ${performance.score}/100 (${performance.strategy || 'mobile'}). Optimization required.`,
        recommendation: 'Compress images into WebP/AVIF format, defer non-critical JavaScript, and eliminate render-blocking stylesheets.',
        source: 'pagespeed',
        details: { score: performance.score, labMetrics: performance.labMetrics },
      });
    } else {
      findings.push({
        id: 'pagespeed-score',
        category: 'performance',
        label: 'Lighthouse Performance Score',
        status: 'fail',
        severity: 'high',
        evidence: `Poor Lighthouse Performance score: ${performance.score}/100 (${performance.strategy || 'mobile'}). Website is significantly bogged down on mobile devices.`,
        recommendation: 'Audit third-party scripts, minify CSS/JS bundles, implement lazy loading for images below the fold, and reduce JavaScript execution time.',
        source: 'pagespeed',
        details: { score: performance.score, labMetrics: performance.labMetrics },
      });
    }
  } else if (!performance.available) {
    findings.push({
      id: 'pagespeed-score',
      category: 'performance',
      label: 'Lighthouse Performance Score',
      status: 'not_checked',
      severity: 'low',
      evidence: performance.note || 'PageSpeed Insights API was not queried or service was unavailable.',
      recommendation: 'Run an on-demand audit in Chrome DevTools Lighthouse to inspect field Core Web Vitals.',
      source: 'pagespeed',
    });
  }

  return findings;
}
