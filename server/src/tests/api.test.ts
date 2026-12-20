import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../../server.js';
import type { Express } from 'express';

describe('Server API Endpoints', () => {
  let app: Express;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    app = await createApp();
  });

  it('GET /api/health returns 200 OK with status and timestamp', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('LocalBiz Audit Engine');
    expect(typeof res.body.uptime).toBe('number');
  });

  it('GET /api/version returns version information', async () => {
    const res = await request(app).get('/api/version');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('LocalBiz Audit');
    expect(res.body.version).toBe('1.0.0');
  });

  it('GET /api/sample-report returns structured sample report', async () => {
    const res = await request(app).get('/api/sample-report');
    expect(res.status).toBe(200);
    expect(res.body.id).toBe('sample-localbiz-audit-report');
    expect(res.body.scores).toBeDefined();
    expect(res.body.findings.length).toBeGreaterThan(0);
    expect(res.body.recommendations.length).toBeGreaterThan(0);
    expect(res.body.outreachDraft).toBeDefined();
  });

  it('POST /api/audit rejects empty URL with 400', async () => {
    const res = await request(app).post('/api/audit').send({ url: '' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_URL');
  });

  it('POST /api/audit blocks localhost URL with 403', async () => {
    const res = await request(app).post('/api/audit').send({ url: 'http://localhost:3000' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('URL_BLOCKED');
  });

  it('POST /api/audit blocks cloud metadata endpoint with 403', async () => {
    const res = await request(app).post('/api/audit').send({ url: 'http://169.254.169.254/latest/meta-data/' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('URL_BLOCKED');
  });
});
