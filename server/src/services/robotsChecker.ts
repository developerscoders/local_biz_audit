import { safeFetch } from './safeFetch.js';

export interface RobotsCheckResult {
  checked: boolean;
  exists: boolean;
  statusCode?: number;
  url: string;
  hasRootDisallow: boolean;
  declaredSitemaps: string[];
  rulesCount: number;
  contentSnippet?: string;
  error?: string;
}

export async function checkRobotsTxt(baseUrl: string): Promise<RobotsCheckResult> {
  let robotsUrl = '';
  try {
    const origin = new URL(baseUrl).origin;
    robotsUrl = `${origin}/robots.txt`;

    const res = await safeFetch(robotsUrl, {
      timeoutMs: 6000,
      expectedContentType: 'text',
      maxSizeBytes: 500 * 1024, // 500 KB limit for robots.txt
    });

    if (res.statusCode === 200 && res.body.trim().length > 0) {
      const lines = res.body.split('\n');
      const declaredSitemaps: string[] = [];
      let hasRootDisallow = false;
      let rulesCount = 0;

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;

        if (/^sitemap:\s*/i.test(line)) {
          const sitemapUrl = line.replace(/^sitemap:\s*/i, '').trim();
          if (sitemapUrl) declaredSitemaps.push(sitemapUrl);
        }

        if (/^disallow:\s*\/$/i.test(line)) {
          hasRootDisallow = true;
        }

        if (/^(allow|disallow|user-agent):/i.test(line)) {
          rulesCount++;
        }
      }

      return {
        checked: true,
        exists: true,
        statusCode: 200,
        url: robotsUrl,
        hasRootDisallow,
        declaredSitemaps,
        rulesCount,
        contentSnippet: res.body.slice(0, 300),
      };
    }

    return {
      checked: true,
      exists: false,
      statusCode: res.statusCode,
      url: robotsUrl,
      hasRootDisallow: false,
      declaredSitemaps: [],
      rulesCount: 0,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return {
      checked: true,
      exists: false,
      url: robotsUrl || `${baseUrl}/robots.txt`,
      hasRootDisallow: false,
      declaredSitemaps: [],
      rulesCount: 0,
      error: errMsg,
    };
  }
}
