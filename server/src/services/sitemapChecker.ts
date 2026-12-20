import { safeFetch } from './safeFetch.js';

export interface SitemapCheckResult {
  checked: boolean;
  found: boolean;
  url?: string;
  isIndex: boolean;
  itemCountEstimate: number;
  statusCode?: number;
  error?: string;
}

export async function checkSitemap(
  baseUrl: string,
  declaredSitemaps: string[] = []
): Promise<SitemapCheckResult> {
  const candidates: string[] = [];
  try {
    const origin = new URL(baseUrl).origin;

    // Prioritize declared sitemaps from robots.txt
    for (const s of declaredSitemaps) {
      if (!candidates.includes(s)) candidates.push(s);
    }

    // Default conventions
    const defaultSitemap = `${origin}/sitemap.xml`;
    const defaultIndex = `${origin}/sitemap_index.xml`;
    if (!candidates.includes(defaultSitemap)) candidates.push(defaultSitemap);
    if (!candidates.includes(defaultIndex)) candidates.push(defaultIndex);

    for (const candidate of candidates.slice(0, 3)) {
      try {
        const res = await safeFetch(candidate, {
          timeoutMs: 6000,
          maxSizeBytes: 1024 * 1024, // 1 MB
        });

        if (res.statusCode === 200 && res.body.includes('<')) {
          const bodyLower = res.body.toLowerCase();
          const isUrlset = bodyLower.includes('<urlset');
          const isIndex = bodyLower.includes('<sitemapindex');

          if (isUrlset || isIndex || bodyLower.includes('<loc>')) {
            // Count <loc> entries
            const locMatches = res.body.match(/<loc>/gi);
            const count = locMatches ? locMatches.length : 1;

            return {
              checked: true,
              found: true,
              url: candidate,
              isIndex,
              itemCountEstimate: count,
              statusCode: 200,
            };
          }
        }
      } catch {
        // Try next candidate
      }
    }

    return {
      checked: true,
      found: false,
      isIndex: false,
      itemCountEstimate: 0,
      statusCode: 404,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return {
      checked: true,
      found: false,
      isIndex: false,
      itemCountEstimate: 0,
      error: errMsg,
    };
  }
}
