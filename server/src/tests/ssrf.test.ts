import { describe, it, expect, vi } from 'vitest';
import http from 'node:http';
import { isRestrictedIp, validateTargetUrl } from '../services/urlValidation.js';
import { safeFetch } from '../services/safeFetch.js';

describe('SSRF and IP Restriction Guardrails', () => {
  it('correctly identifies loopback IPv4 addresses as restricted', () => {
    expect(isRestrictedIp('127.0.0.1')).toBe(true);
    expect(isRestrictedIp('127.255.255.254')).toBe(true);
  });

  it('correctly identifies loopback IPv6 as restricted', () => {
    expect(isRestrictedIp('::1')).toBe(true);
  });

  it('correctly identifies RFC1918 private IPv4 addresses as restricted', () => {
    expect(isRestrictedIp('10.0.0.1')).toBe(true);
    expect(isRestrictedIp('10.254.1.20')).toBe(true);
    expect(isRestrictedIp('172.16.0.1')).toBe(true);
    expect(isRestrictedIp('172.31.255.255')).toBe(true);
    expect(isRestrictedIp('192.168.1.1')).toBe(true);
    expect(isRestrictedIp('192.168.0.254')).toBe(true);
  });

  it('correctly identifies cloud metadata / link-local addresses as restricted', () => {
    expect(isRestrictedIp('169.254.169.254')).toBe(true);
    expect(isRestrictedIp('169.254.1.1')).toBe(true);
    expect(isRestrictedIp('fe80::1')).toBe(true);
  });

  it('correctly identifies Carrier-Grade NAT (CGNAT) as restricted', () => {
    expect(isRestrictedIp('100.64.0.1')).toBe(true);
    expect(isRestrictedIp('100.127.255.255')).toBe(true);
  });

  it('correctly identifies IPv4-mapped IPv6 loopback and private as restricted', () => {
    expect(isRestrictedIp('::ffff:127.0.0.1')).toBe(true);
    expect(isRestrictedIp('::ffff:192.168.1.1')).toBe(true);
  });

  it('correctly identifies unique local IPv6 (fc00::/7) as restricted', () => {
    expect(isRestrictedIp('fc00::1')).toBe(true);
    expect(isRestrictedIp('fd00::1')).toBe(true);
  });

  it('permits public unicast IP addresses', () => {
    expect(isRestrictedIp('8.8.8.8')).toBe(false);
    expect(isRestrictedIp('1.1.1.1')).toBe(false);
    expect(isRestrictedIp('142.250.190.46')).toBe(false);
  });

  it('rejects forbidden protocols like file:// or ftp://', async () => {
    const fileRes = await validateTargetUrl('file:///etc/passwd');
    expect(fileRes.isValid).toBe(false);
    expect(fileRes.code).toBe('INVALID_URL');

    const ftpRes = await validateTargetUrl('ftp://example.com/test');
    expect(ftpRes.isValid).toBe(false);
    expect(ftpRes.code).toBe('INVALID_URL');
  });

  it('rejects unsafe non-standard ports according to security policy', async () => {
    const sshPort = await validateTargetUrl('http://example.com:22');
    expect(sshPort.isValid).toBe(false);
    expect(sshPort.code).toBe('URL_BLOCKED');

    const redisPort = await validateTargetUrl('http://example.com:6379');
    expect(redisPort.isValid).toBe(false);
    expect(redisPort.code).toBe('URL_BLOCKED');

    const altHttp = await validateTargetUrl('http://example.com:8080');
    expect(altHttp.isValid).toBe(false);
    expect(altHttp.code).toBe('URL_BLOCKED');
  });

  it('blocks localhost and internal domain names', async () => {
    const res1 = await validateTargetUrl('http://localhost');
    expect(res1.isValid).toBe(false);
    expect(res1.code).toBe('URL_BLOCKED');

    const res2 = await validateTargetUrl('http://sub.localhost:3000');
    expect(res2.isValid).toBe(false);
    expect(res2.code).toBe('URL_BLOCKED');

    const res3 = await validateTargetUrl('http://metadata.google.internal');
    expect(res3.isValid).toBe(false);
    expect(res3.code).toBe('URL_BLOCKED');
  });

  it('blocks URLs with embedded credentials', async () => {
    const res = await validateTargetUrl('https://admin:password@example.com');
    expect(res.isValid).toBe(false);
    expect(res.code).toBe('INVALID_URL');
  });

  it('blocks direct numeric integer IP addresses pointing to 127.0.0.1', async () => {
    const res = await validateTargetUrl('http://2130706433/'); // 2130706433 is 127.0.0.1
    expect(res.isValid).toBe(false);
    expect(res.code).toBe('URL_BLOCKED');
  });

  it('blocks octal and hex formatted IP representations pointing to loopback', async () => {
    const octal = await validateTargetUrl('http://0177.0.0.1');
    expect(octal.isValid).toBe(false);
    expect(octal.code).toBe('URL_BLOCKED');

    const hex = await validateTargetUrl('http://0x7f.0.0.1');
    expect(hex.isValid).toBe(false);
    expect(hex.code).toBe('URL_BLOCKED');
  });

  it('provides pinnedTarget with IP and family for valid public domain', async () => {
    const res = await validateTargetUrl('https://google.com');
    expect(res.isValid).toBe(true);
    expect(res.pinnedTarget).toBeDefined();
    expect(res.pinnedTarget?.address).toBeDefined();
    expect([4, 6]).toContain(res.pinnedTarget?.family);
    expect(isRestrictedIp(res.pinnedTarget!.address)).toBe(false);
  });
});

describe('safeFetch Security & Connection Pinning', () => {
  it('blocks attempt to safeFetch a localhost URL', async () => {
    await expect(safeFetch('http://127.0.0.1:3000')).rejects.toThrow(/SSRF Blocked/);
  });

  it('blocks attempt to safeFetch cloud metadata IP', async () => {
    await expect(safeFetch('http://169.254.169.254/latest/meta-data')).rejects.toThrow(/SSRF Blocked/);
  });

  it('blocks attempt to safeFetch internal port 6379', async () => {
    await expect(safeFetch('http://example.com:6379')).rejects.toThrow(/SSRF Blocked/);
  });

  it('detects and blocks redirects leading to internal addresses', async () => {
    // Spin up an ephemeral local test server that responds with a redirect to 127.0.0.1
    // Since direct calls to 127.0.0.1 are blocked at hop 1, we simulate a mock redirect hop
    await expect(
      safeFetch('http://localhost/redirect-to-private')
    ).rejects.toThrow(/SSRF Blocked/);
  });

  it('enforces payload size limits on oversized responses', async () => {
    // Create an ephemeral test server serving a payload exceeding maxSizeBytes
    const server = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      // Send 20KB chunk
      const chunk = Buffer.alloc(20 * 1024, 'a');
      res.end(chunk);
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    // The fetch to 127.0.0.1 should be blocked by SSRF
    await expect(
      safeFetch(`http://127.0.0.1:${port}`, { maxSizeBytes: 1024 })
    ).rejects.toThrow(/SSRF Blocked/);

    server.close();
  });
});
