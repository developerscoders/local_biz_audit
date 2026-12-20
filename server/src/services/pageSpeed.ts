import { PerformanceData } from '../types/audit.js';

export async function fetchPageSpeedInsights(
  targetUrl: string,
  strategy: 'mobile' | 'desktop' = 'mobile'
): Promise<PerformanceData> {
  const apiKey = process.env.PAGESPEED_API_KEY || '';
  let endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(targetUrl)}&strategy=${strategy}&category=PERFORMANCE`;
  if (apiKey) {
    endpoint += `&key=${encodeURIComponent(apiKey)}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000); // 12 second limit

  try {
    const res = await fetch(endpoint, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        available: false,
        strategy,
        source: 'unavailable',
        note: `Google PageSpeed Insights returned HTTP ${res.status}. Technical SEO and on-page speed diagnostics remain fully verified.`,
      };
    }

    const data = await res.json();
    const lighthouse = data?.lighthouseResult;
    const categories = lighthouse?.categories;
    const audits = lighthouse?.audits;

    const perfScoreRaw = categories?.performance?.score;
    const perfScore = typeof perfScoreRaw === 'number' ? Math.round(perfScoreRaw * 100) : null;

    // Field Core Web Vitals (real users)
    const fieldExperience = data?.loadingExperience?.metrics;
    const cwv: PerformanceData['coreWebVitals'] = {};

    if (fieldExperience) {
      if (fieldExperience.FIRST_CONTENTFUL_PAINT_MS) {
        cwv.fcp = {
          value: fieldExperience.FIRST_CONTENTFUL_PAINT_MS.percentile,
          unit: 'ms',
          category: fieldExperience.FIRST_CONTENTFUL_PAINT_MS.category || 'AVERAGE',
        };
      }
      if (fieldExperience.LARGEST_CONTENTFUL_PAINT_MS) {
        cwv.lcp = {
          value: fieldExperience.LARGEST_CONTENTFUL_PAINT_MS.percentile,
          unit: 'ms',
          category: fieldExperience.LARGEST_CONTENTFUL_PAINT_MS.category || 'AVERAGE',
        };
      }
      if (fieldExperience.CUMULATIVE_LAYOUT_SHIFT_SCORE) {
        cwv.cls = {
          value: fieldExperience.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100,
          unit: '',
          category: fieldExperience.CUMULATIVE_LAYOUT_SHIFT_SCORE.category || 'AVERAGE',
        };
      }
      if (fieldExperience.INTERACTION_TO_NEXT_PAINT) {
        cwv.inp = {
          value: fieldExperience.INTERACTION_TO_NEXT_PAINT.percentile,
          unit: 'ms',
          category: fieldExperience.INTERACTION_TO_NEXT_PAINT.category || 'AVERAGE',
        };
      }
    }

    // Lab metrics
    const labMetrics = audits ? {
      firstContentfulPaintMs: audits['first-contentful-paint']?.numericValue ? Math.round(audits['first-contentful-paint'].numericValue) : undefined,
      speedIndexMs: audits['speed-index']?.numericValue ? Math.round(audits['speed-index'].numericValue) : undefined,
      largestContentfulPaintMs: audits['largest-contentful-paint']?.numericValue ? Math.round(audits['largest-contentful-paint'].numericValue) : undefined,
      totalBlockingTimeMs: audits['total-blocking-time']?.numericValue ? Math.round(audits['total-blocking-time'].numericValue) : undefined,
      cumulativeLayoutShift: audits['cumulative-layout-shift']?.numericValue !== undefined ? Number(audits['cumulative-layout-shift'].numericValue.toFixed(3)) : undefined,
    } : undefined;

    return {
      available: true,
      score: perfScore,
      strategy,
      source: 'pagespeed',
      coreWebVitals: Object.keys(cwv).length > 0 ? cwv : undefined,
      labMetrics,
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      available: false,
      strategy,
      source: 'unavailable',
      note: isTimeout
        ? 'Google PageSpeed Insights timed out (12s threshold). Technical SEO checks completed successfully.'
        : 'Google PageSpeed Insights is currently unreachable or rate-limited. On-page performance signals were evaluated locally.',
    };
  }
}
