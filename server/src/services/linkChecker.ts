import { safeFetch } from './safeFetch.js';

export interface BrokenLinkItem {
  url: string;
  statusCode?: number;
  reason: string;
}

export interface LinkCheckSummary {
  checkedCount: number;
  brokenCount: number;
  passedCount: number;
  brokenLinks: BrokenLinkItem[];
}

export async function checkSampleLinks(
  urlsToCheck: string[],
  maxLinks = 5
): Promise<LinkCheckSummary> {
  const targetUrls = urlsToCheck.slice(0, maxLinks);
  const brokenLinks: BrokenLinkItem[] = [];
  let checkedCount = 0;
  let passedCount = 0;

  for (const url of targetUrls) {
    checkedCount++;
    try {
      const res = await safeFetch(url, {
        timeoutMs: 4000,
        maxSizeBytes: 200 * 1024,
      });

      if (res.statusCode >= 400) {
        brokenLinks.push({
          url,
          statusCode: res.statusCode,
          reason: `HTTP ${res.statusCode} ${res.statusText}`,
        });
      } else {
        passedCount++;
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Connection failed';
      brokenLinks.push({
        url,
        reason: errMsg,
      });
    }
  }

  return {
    checkedCount,
    brokenCount: brokenLinks.length,
    passedCount,
    brokenLinks,
  };
}
