import dns from 'node:dns/promises';
import ipaddr from 'ipaddr.js';

export interface PinnedTarget {
  address: string;
  family: 4 | 6;
}

export interface ValidationResult {
  isValid: boolean;
  normalizedUrl?: string;
  error?: string;
  code?: 'INVALID_URL' | 'URL_BLOCKED' | 'DNS_FAILED';
  resolvedIps?: string[];
  pinnedTarget?: PinnedTarget;
}

// Blocked domain suffixes or known metadata hostnames
const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /\.localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /\.lan$/i,
  /\.corp$/i,
  /\.home$/i,
  /\.arpa$/i,
  /^metadata\.google\.internal$/i,
  /^instance-data$/i,
  /^169\.254\.169\.254$/,
];

/**
 * Checks if an IP string falls into restricted / non-public address spaces.
 * Strictly rejects loopback, RFC1918 private, link-local, carrier-grade NAT,
 * multicast, broadcast, unspecified, reserved, IPv4-mapped IPv6, and ULA ranges.
 */
export function isRestrictedIp(ipString: string): boolean {
  if (!ipString || typeof ipString !== 'string') return true;

  try {
    let clean = ipString.trim();
    if (clean.startsWith('[') && clean.endsWith(']')) {
      clean = clean.slice(1, -1);
    }

    let addr = ipaddr.parse(clean);

    // If it is an IPv4-mapped IPv6 address (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1), convert to IPv4
    if (addr.kind() === 'ipv6') {
      const ipv6 = addr as ipaddr.IPv6;
      if (ipv6.isIPv4MappedAddress()) {
        addr = ipv6.toIPv4Address();
      }
    }

    const range = addr.range();

    // Prohibited IP ranges
    const forbiddenRanges: string[] = [
      'loopback',         // 127.0.0.0/8, ::1
      'private',          // 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16
      'linkLocal',        // 169.254.0.0/16, fe80::/10 (Cloud metadata, DHCP)
      'carrierGradeNat',  // 100.64.0.0/10
      'uniqueLocal',      // fc00::/7, fd00::/8
      'multicast',        // 224.0.0.0/4, ff00::/8
      'broadcast',        // 255.255.255.255
      'unspecified',      // 0.0.0.0, ::
      'reserved',         // 240.0.0.0/4
    ];

    if (forbiddenRanges.includes(range)) {
      return true;
    }

    // Additional check for 0.0.0.0/8
    if (addr.kind() === 'ipv4') {
      const bytes = (addr as ipaddr.IPv4).toByteArray();
      if (bytes[0] === 0) return true; // 0.0.0.0/8
    }

    return false;
  } catch {
    // If it cannot be parsed as a valid IP, treat as restricted
    return true;
  }
}

/**
 * Checks for unusual numeric representations of IP addresses:
 * Decimal integer (e.g. 2130706433), octal (e.g. 0177.0.0.1), or hex (e.g. 0x7f000001).
 */
function tryParseNumericIp(hostname: string): string | null {
  // Pure decimal integer (e.g. 2130706433)
  if (/^\d+$/.test(hostname)) {
    const num = Number(hostname);
    if (!isNaN(num) && num >= 0 && num <= 4294967295) {
      return [
        (num >>> 24) & 255,
        (num >>> 16) & 255,
        (num >>> 8) & 255,
        num & 255,
      ].join('.');
    }
  }

  // Hex integer (e.g. 0x7f000001)
  if (/^0x[0-9a-fA-F]+$/i.test(hostname)) {
    const num = parseInt(hostname, 16);
    if (!isNaN(num) && num >= 0 && num <= 4294967295) {
      return [
        (num >>> 24) & 255,
        (num >>> 16) & 255,
        (num >>> 8) & 255,
        num & 255,
      ].join('.');
    }
  }

  // Dotted octal or hex parts (e.g. 0177.0.0.1 or 0x7f.0.0.1)
  const parts = hostname.split('.');
  if (parts.length === 4) {
    const isSpecialDotted = parts.some((p) => /^0[0-7]+$/.test(p) || /^0x[0-9a-fA-F]+$/i.test(p));
    if (isSpecialDotted) {
      try {
        const parsedBytes = parts.map((p) => {
          if (/^0x[0-9a-fA-F]+$/i.test(p)) return parseInt(p, 16);
          if (/^0[0-7]+$/.test(p)) return parseInt(p, 8);
          return parseInt(p, 10);
        });
        if (parsedBytes.every((b) => !isNaN(b) && b >= 0 && b <= 255)) {
          return parsedBytes.join('.');
        }
      } catch {
        return null;
      }
    }
  }

  return null;
}

/**
 * Validates a target URL against SSRF threats, malicious schemes, credentials,
 * non-standard ports, restricted hostnames, and restricted IP spaces.
 * Performs pre-connection DNS resolution and pins a verified target IP.
 */
export async function validateTargetUrl(rawUrl: string): Promise<ValidationResult> {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { isValid: false, error: 'URL is required', code: 'INVALID_URL' };
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) {
    return {
      isValid: false,
      error: 'URL exceeds maximum length of 2048 characters',
      code: 'INVALID_URL',
    };
  }

  // Check scheme
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//);
  let urlToParse = trimmed;
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return {
        isValid: false,
        error: `Protocol '${scheme}:' is forbidden. Only HTTP and HTTPS are permitted.`,
        code: 'INVALID_URL',
      };
    }
  } else {
    // If no scheme, default to https://
    urlToParse = `https://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(urlToParse);
  } catch {
    return { isValid: false, error: 'Malformed or invalid URL syntax', code: 'INVALID_URL' };
  }

  // Enforce HTTP / HTTPS protocol only
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      isValid: false,
      error: 'Only HTTP and HTTPS protocols are permitted',
      code: 'INVALID_URL',
    };
  }

  // Disallow user credentials in URL (e.g. https://user:pass@example.com)
  if (parsed.username || parsed.password) {
    return {
      isValid: false,
      error: 'URLs containing user credentials are not permitted',
      code: 'INVALID_URL',
    };
  }

  // Strict port enforcement: only standard web ports allowed
  if (parsed.port) {
    const portNum = Number(parsed.port);
    const isStandardHttp = parsed.protocol === 'http:' && portNum === 80;
    const isStandardHttps = parsed.protocol === 'https:' && portNum === 443;
    if (!isStandardHttp && !isStandardHttps) {
      return {
        isValid: false,
        error: `Non-standard port '${parsed.port}' is forbidden. Only standard web ports (80 for HTTP, 443 for HTTPS) are permitted.`,
        code: 'URL_BLOCKED',
      };
    }
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname) {
    return { isValid: false, error: 'Invalid hostname in URL', code: 'INVALID_URL' };
  }

  // Reject blocked host patterns (localhost, .local, metadata, etc.)
  for (const pattern of BLOCKED_HOST_PATTERNS) {
    if (pattern.test(hostname)) {
      return {
        isValid: false,
        error: 'Target hostname is restricted or belongs to an internal network',
        code: 'URL_BLOCKED',
      };
    }
  }

  // Check if hostname is an unusual numeric/octal/hex IP
  const numericIp = tryParseNumericIp(hostname);
  if (numericIp) {
    if (isRestrictedIp(numericIp)) {
      return {
        isValid: false,
        error: `Target points to a restricted numeric IP address (${numericIp})`,
        code: 'URL_BLOCKED',
      };
    }
  }

  // Check if hostname is directly an IP address
  let directIpCheck = hostname;
  if (directIpCheck.startsWith('[') && directIpCheck.endsWith(']')) {
    directIpCheck = directIpCheck.slice(1, -1);
  }

  if (ipaddr.isValid(directIpCheck)) {
    if (isRestrictedIp(directIpCheck)) {
      return {
        isValid: false,
        error: 'Target points to a private, loopback, or reserved IP address',
        code: 'URL_BLOCKED',
      };
    }

    // Direct public IP target
    const parsedAddr = ipaddr.parse(directIpCheck);
    return {
      isValid: true,
      normalizedUrl: parsed.toString(),
      resolvedIps: [directIpCheck],
      pinnedTarget: {
        address: directIpCheck,
        family: parsedAddr.kind() === 'ipv6' ? 6 : 4,
      },
    };
  }

  // Resolve DNS to verify all destination IPs and select connection pin
  try {
    const lookupResults = await dns.lookup(hostname, { all: true });

    if (!lookupResults || lookupResults.length === 0) {
      return {
        isValid: false,
        error: 'Could not resolve domain name via DNS',
        code: 'DNS_FAILED',
      };
    }

    const resolvedIps = lookupResults.map((r) => r.address);

    for (const item of lookupResults) {
      if (isRestrictedIp(item.address)) {
        return {
          isValid: false,
          error: `Resolved IP address '${item.address}' belongs to a private, loopback, or restricted network`,
          code: 'URL_BLOCKED',
        };
      }
    }

    const firstTarget = lookupResults[0];
    const pinnedTarget: PinnedTarget = {
      address: firstTarget.address,
      family: firstTarget.family === 6 ? 6 : 4,
    };

    return {
      isValid: true,
      normalizedUrl: parsed.toString(),
      resolvedIps,
      pinnedTarget,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return {
      isValid: false,
      error: `DNS resolution failed: ${errMsg}`,
      code: 'DNS_FAILED',
    };
  }
}
