import { Agent, fetch as undiciFetch } from 'undici';
import { validateTargetUrl, PinnedTarget } from './urlValidation.js';

export interface SafeFetchOptions {
  maxRedirects?: number;
  timeoutMs?: number;
  maxSizeBytes?: number;
  expectedContentType?: 'html' | 'text' | 'any';
  customHeaders?: Record<string, string>;
}

export interface SafeFetchResult {
  statusCode: number;
  statusText: string;
  finalUrl: string;
  redirectCount: number;
  redirectChain: string[];
  headers: Record<string, string>;
  body: string;
  responseTimeMs: number;
  contentLength: number;
  pinnedIp: string;
}

const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_MAX_REDIRECTS = 5;
const DEFAULT_MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (compatible; LocalBizAudit/1.0; +https://localbiz-audit.example.com/bot)';

// Sensitive headers that must NEVER be forwarded to audited target sites
const SENSITIVE_HEADERS = new Set([
  'cookie',
  'cookie2',
  'authorization',
  'proxy-authorization',
  'x-api-key',
  'x-auth-token',
  'set-cookie',
]);

/**
 * Filters out sensitive headers from custom headers to prevent leaking credentials
 */
function sanitizeHeaders(headers?: Record<string, string>): Record<string, string> {
  if (!headers) return {};
  const clean: Record<string, string> = {};
  for (const [key, val] of Object.entries(headers)) {
    if (!SENSITIVE_HEADERS.has(key.toLowerCase())) {
      clean[key] = val;
    }
  }
  return clean;
}

/**
 * Creates an undici Agent that pins outbound socket connection to the pre-validated IP.
 * This completely closes the DNS validation-to-connection TOCTOU gap while
 * preserving SNI, TLS certificate validation, and hostname verification.
 */
function createPinnedAgent(pinned: PinnedTarget, timeoutMs: number): Agent {
  return new Agent({
    connect: {
      lookup: (_hostname: string, opts: any, callback: any) => {
        let cb = callback;
        let options = opts;
        if (typeof options === 'function') {
          cb = options;
          options = {};
        }

        // Return the exact previously-validated IP address
        if (options && options.all) {
          cb(null, [{ address: pinned.address, family: pinned.family }]);
        } else {
          cb(null, pinned.address, pinned.family);
        }
      },
      timeout: timeoutMs,
    },
    pipelining: 0,
  });
}

/**
 * Performs a secure HTTP/HTTPS fetch with connection-level IP pinning,
 * SSRF validation at every hop, redirect verification, timeout control,
 * and strict payload size bounds.
 */
export async function safeFetch(
  targetUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const maxRedirects = options.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxSizeBytes = options.maxSizeBytes ?? DEFAULT_MAX_SIZE_BYTES;
  const expectedContentType = options.expectedContentType ?? 'any';
  const sanitizedHeaders = sanitizeHeaders(options.customHeaders);

  let currentUrl = targetUrl;
  let redirectCount = 0;
  const redirectChain: string[] = [targetUrl];
  let lastPinnedIp = '';

  const startTime = Date.now();

  while (redirectCount <= maxRedirects) {
    // 1. Validate target URL and resolve IP prior to every request hop
    const validation = await validateTargetUrl(currentUrl);
    if (!validation.isValid || !validation.normalizedUrl || !validation.pinnedTarget) {
      const err = new Error(`SSRF Blocked: ${validation.error || 'Target URL is not permitted'}`);
      (err as any).code = validation.code || 'URL_BLOCKED';
      throw err;
    }

    currentUrl = validation.normalizedUrl;
    const pinnedTarget = validation.pinnedTarget;
    lastPinnedIp = pinnedTarget.address;

    // 2. Pin the actual socket connection to the validated IP for this hop
    const dispatcher = createPinnedAgent(pinnedTarget, timeoutMs);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await undiciFetch(currentUrl, {
        method: 'GET',
        dispatcher,
        redirect: 'manual', // Enforce manual redirect handling to re-validate each destination
        signal: controller.signal,
        headers: {
          'User-Agent': DEFAULT_USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5',
          'Accept-Language': 'en-US,en;q=0.9',
          ...sanitizedHeaders,
        },
      });

      clearTimeout(timer);

      // 3. Handle redirects (301, 302, 303, 307, 308)
      if (
        response.status >= 300 &&
        response.status < 400 &&
        response.headers.has('location')
      ) {
        redirectCount++;
        if (redirectCount > maxRedirects) {
          throw new Error(`Exceeded maximum allowed redirects (${maxRedirects})`);
        }

        const rawLocation = response.headers.get('location') || '';
        if (!rawLocation) {
          throw new Error('Redirect returned empty Location header');
        }

        // Safely resolve relative redirects against current URL
        const nextUrl = new URL(rawLocation, currentUrl).toString();
        redirectChain.push(nextUrl);
        currentUrl = nextUrl;
        continue;
      }

      const responseTimeMs = Date.now() - startTime;

      // Extract response headers into a clean record
      const headersRecord: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headersRecord[key.toLowerCase()] = value;
      });

      // Optional content-type check
      const contentType = headersRecord['content-type'] || '';
      if (expectedContentType === 'html') {
        const isHtml =
          contentType.includes('text/html') ||
          contentType.includes('application/xhtml+xml');
        if (!isHtml && !contentType.includes('text/xml')) {
          // Warning or non-fatal inspection
        }
      }

      // Check Content-Length header if present
      const reportedLength = parseInt(headersRecord['content-length'] || '0', 10);
      if (reportedLength > maxSizeBytes) {
        throw new Error(
          `Response size (${reportedLength} bytes) exceeds maximum permitted limit (${maxSizeBytes} bytes)`
        );
      }

      // Read response body with streaming chunk size limit
      const reader = response.body?.getReader();
      if (!reader) {
        const text = await response.text();
        if (text.length > maxSizeBytes) {
          throw new Error(`Response body exceeds maximum allowed size`);
        }
        return {
          statusCode: response.status,
          statusText: response.statusText,
          finalUrl: currentUrl,
          redirectCount,
          redirectChain,
          headers: headersRecord,
          body: text,
          responseTimeMs,
          contentLength: text.length,
          pinnedIp: lastPinnedIp,
        };
      }

      const chunks: Uint8Array[] = [];
      let totalBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.length;
          if (totalBytes > maxSizeBytes) {
            reader.cancel();
            throw new Error(
              `Response body exceeds maximum size limit of ${maxSizeBytes} bytes`
            );
          }
          chunks.push(value);
        }
      }

      // Decode UTF-8 string
      const decoder = new TextDecoder('utf-8', { fatal: false });
      let combinedText = '';
      for (const chunk of chunks) {
        combinedText += decoder.decode(chunk, { stream: true });
      }
      combinedText += decoder.decode();

      return {
        statusCode: response.status,
        statusText: response.statusText,
        finalUrl: currentUrl,
        redirectCount,
        redirectChain,
        headers: headersRecord,
        body: combinedText,
        responseTimeMs,
        contentLength: totalBytes,
        pinnedIp: lastPinnedIp,
      };
    } catch (err: unknown) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(`Request timed out after ${timeoutMs}ms`);
      }
      throw err;
    }
  }

  throw new Error(`Exceeded maximum allowed redirects (${maxRedirects})`);
}
