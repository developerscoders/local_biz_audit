import * as cheerio from 'cheerio';
import { SafeFetchResult } from './safeFetch.js';

export interface PageScanResults {
  title: {
    exists: boolean;
    text: string;
    length: number;
    isOptimal: boolean;
  };
  metaDescription: {
    exists: boolean;
    text: string;
    length: number;
    isOptimal: boolean;
  };
  canonical: {
    exists: boolean;
    url: string;
    isSelfReferential: boolean;
  };
  robotsMeta: {
    exists: boolean;
    content: string;
    hasNoindex: boolean;
    hasNofollow: boolean;
  };
  xRobotsHeader: {
    exists: boolean;
    content: string;
    hasNoindex: boolean;
  };
  viewport: {
    exists: boolean;
    content: string;
    isResponsive: boolean;
  };
  htmlLang: {
    exists: boolean;
    value: string;
  };
  charset: {
    exists: boolean;
    value: string;
  };
  headings: {
    h1Count: number;
    h1Texts: string[];
    h2Count: number;
    h3Count: number;
  };
  images: {
    total: number;
    missingAltCount: number;
    emptyAltCount: number;
    sampleMissingAlt: string[];
  };
  openGraph: {
    hasTitle: boolean;
    hasDescription: boolean;
    hasImage: boolean;
    title: string;
    description: string;
    image: string;
  };
  twitterCard: {
    hasCard: boolean;
    hasTitle: boolean;
    cardType: string;
    title: string;
  };
  structuredData: {
    exists: boolean;
    count: number;
    types: string[];
  };
  securityHeaders: {
    hsts: boolean;
    xContentTypeOptions: boolean;
    xFrameOptions: boolean;
    contentSecurityPolicy: boolean;
  };
  mixedContent: {
    hasMixedContent: boolean;
    insecureResourceCount: number;
    sampleInsecureUrls: string[];
  };
  links: {
    total: number;
    internalCount: number;
    externalCount: number;
    emptyTextCount: number;
    sampleInternalUrls: string[];
  };
}

export function scanHtml(
  fetchResult: SafeFetchResult,
  targetUrl: string
): PageScanResults {
  const $ = cheerio.load(fetchResult.body);
  const currentUrlObj = new URL(fetchResult.finalUrl);
  const baseDomain = currentUrlObj.hostname;

  // Title
  const titleTag = $('head > title').first().text().trim() || $('title').first().text().trim();
  const titleLength = titleTag.length;
  const titleOptimal = titleLength >= 30 && titleLength <= 65;

  // Meta description
  const metaDesc = $('meta[name="description" i]').attr('content')?.trim() || '';
  const descLength = metaDesc.length;
  const descOptimal = descLength >= 120 && descLength <= 165;

  // Canonical tag
  const canonicalUrl = $('link[rel="canonical" i]').attr('href')?.trim() || '';
  let isSelfReferential = false;
  if (canonicalUrl) {
    try {
      const parsedCanonical = new URL(canonicalUrl, fetchResult.finalUrl);
      isSelfReferential = parsedCanonical.origin === currentUrlObj.origin &&
        parsedCanonical.pathname.replace(/\/$/, '') === currentUrlObj.pathname.replace(/\/$/, '');
    } catch {
      isSelfReferential = false;
    }
  }

  // Robots meta
  const robotsMetaContent = $('meta[name="robots" i]').attr('content')?.toLowerCase() || '';
  const hasNoindex = robotsMetaContent.includes('noindex');
  const hasNofollow = robotsMetaContent.includes('nofollow');

  // X-Robots-Tag header
  const xRobotsHeader = fetchResult.headers['x-robots-tag'] || '';
  const xRobotsNoindex = xRobotsHeader.toLowerCase().includes('noindex');

  // Viewport
  const viewportContent = $('meta[name="viewport" i]').attr('content')?.toLowerCase() || '';
  const isResponsive = viewportContent.includes('width=device-width');

  // HTML lang
  const htmlLang = $('html').attr('lang')?.trim() || '';

  // Charset
  const charset = $('meta[charset]').attr('charset')?.trim() ||
    $('meta[http-equiv="Content-Type" i]').attr('content')?.trim() || '';

  // Headings
  const h1Texts: string[] = [];
  $('h1').each((_, el) => {
    const text = $(el).text().trim();
    if (text) h1Texts.push(text.slice(0, 100));
  });
  const h2Count = $('h2').length;
  const h3Count = $('h3').length;

  // Images & Alt text
  let totalImages = 0;
  let missingAltCount = 0;
  let emptyAltCount = 0;
  const sampleMissingAlt: string[] = [];

  $('img').each((_, el) => {
    totalImages++;
    const alt = $(el).attr('alt');
    const src = $(el).attr('src') || $(el).attr('data-src') || 'unspecified';
    if (alt === undefined) {
      missingAltCount++;
      if (sampleMissingAlt.length < 5) sampleMissingAlt.push(src);
    } else if (alt.trim() === '') {
      emptyAltCount++;
    }
  });

  // OpenGraph
  const ogTitle = $('meta[property="og:title" i]').attr('content')?.trim() || '';
  const ogDesc = $('meta[property="og:description" i]').attr('content')?.trim() || '';
  const ogImage = $('meta[property="og:image" i]').attr('content')?.trim() || '';

  // Twitter Card
  const twitterCardType = $('meta[name="twitter:card" i]').attr('content')?.trim() || '';
  const twitterTitle = $('meta[name="twitter:title" i]').attr('content')?.trim() || '';

  // Structured Data (JSON-LD)
  let structuredDataCount = 0;
  const schemaTypes: string[] = [];

  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const rawJson = $(el).html();
      if (rawJson) {
        const parsed = JSON.parse(rawJson);
        structuredDataCount++;
        if (parsed['@type']) {
          schemaTypes.push(String(parsed['@type']));
        } else if (Array.isArray(parsed['@graph'])) {
          for (const item of parsed['@graph']) {
            if (item['@type']) schemaTypes.push(String(item['@type']));
          }
        }
      }
    } catch {
      // Ignored malformed JSON-LD scripts
    }
  });

  // Security Headers
  const hsts = Boolean(fetchResult.headers['strict-transport-security']);
  const xContentTypeOptions = Boolean(fetchResult.headers['x-content-type-options']);
  const xFrameOptions = Boolean(fetchResult.headers['x-frame-options']);
  const contentSecurityPolicy = Boolean(fetchResult.headers['content-security-policy']);

  // Mixed Content detection (if HTTPS)
  let insecureResourceCount = 0;
  const sampleInsecureUrls: string[] = [];
  const isHttps = currentUrlObj.protocol === 'https:';

  if (isHttps) {
    $('script[src], link[rel="stylesheet"][href], img[src], iframe[src]').each((_, el) => {
      const src = $(el).attr('src') || $(el).attr('href') || '';
      if (src.startsWith('http://')) {
        insecureResourceCount++;
        if (sampleInsecureUrls.length < 5) sampleInsecureUrls.push(src);
      }
    });
  }

  // Links
  let totalLinks = 0;
  let internalCount = 0;
  let externalCount = 0;
  let emptyTextCount = 0;
  const sampleInternalUrls: string[] = [];

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href')?.trim();
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return;
    }

    totalLinks++;
    const linkText = $(el).text().trim();
    if (!linkText && $(el).find('img').length === 0) {
      emptyTextCount++;
    }

    try {
      const resolved = new URL(href, fetchResult.finalUrl);
      if (resolved.hostname === baseDomain) {
        internalCount++;
        if (sampleInternalUrls.length < 8 && !sampleInternalUrls.includes(resolved.toString())) {
          sampleInternalUrls.push(resolved.toString());
        }
      } else {
        externalCount++;
      }
    } catch {
      // Malformed href
    }
  });

  return {
    title: {
      exists: Boolean(titleTag),
      text: titleTag,
      length: titleLength,
      isOptimal: titleOptimal,
    },
    metaDescription: {
      exists: Boolean(metaDesc),
      text: metaDesc,
      length: descLength,
      isOptimal: descOptimal,
    },
    canonical: {
      exists: Boolean(canonicalUrl),
      url: canonicalUrl,
      isSelfReferential,
    },
    robotsMeta: {
      exists: Boolean(robotsMetaContent),
      content: robotsMetaContent,
      hasNoindex,
      hasNofollow,
    },
    xRobotsHeader: {
      exists: Boolean(xRobotsHeader),
      content: xRobotsHeader,
      hasNoindex: xRobotsNoindex,
    },
    viewport: {
      exists: Boolean(viewportContent),
      content: viewportContent,
      isResponsive,
    },
    htmlLang: {
      exists: Boolean(htmlLang),
      value: htmlLang,
    },
    charset: {
      exists: Boolean(charset),
      value: charset,
    },
    headings: {
      h1Count: h1Texts.length,
      h1Texts,
      h2Count,
      h3Count,
    },
    images: {
      total: totalImages,
      missingAltCount,
      emptyAltCount,
      sampleMissingAlt,
    },
    openGraph: {
      hasTitle: Boolean(ogTitle),
      hasDescription: Boolean(ogDesc),
      hasImage: Boolean(ogImage),
      title: ogTitle,
      description: ogDesc,
      image: ogImage,
    },
    twitterCard: {
      hasCard: Boolean(twitterCardType),
      hasTitle: Boolean(twitterTitle),
      cardType: twitterCardType,
      title: twitterTitle,
    },
    structuredData: {
      exists: structuredDataCount > 0,
      count: structuredDataCount,
      types: Array.from(new Set(schemaTypes)),
    },
    securityHeaders: {
      hsts,
      xContentTypeOptions,
      xFrameOptions,
      contentSecurityPolicy,
    },
    mixedContent: {
      hasMixedContent: insecureResourceCount > 0,
      insecureResourceCount,
      sampleInsecureUrls,
    },
    links: {
      total: totalLinks,
      internalCount,
      externalCount,
      emptyTextCount,
      sampleInternalUrls,
    },
  };
}
