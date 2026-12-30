import { describe, expect, it } from 'vitest';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { registerJwtAuthentication } from '../auth/auth.middleware.js';
import { JwtService } from '../auth/jwt.service.js';
import { requirePermission } from '../shared/auth.js';

const service = new JwtService('isolated-test-fixture-only-no-live-key', '5m', '1h');
const account = { id: 'fixture', email: 'fixture@example.test', role: 'Creator', permissions: ['dashboard:read'] };

async function runHook(token: string, legacy = false) {
  let hook!: (request: FastifyRequest) => Promise<void>;
  const app = {
    decorateRequest() {},
    addHook(_name: string, handler: typeof hook) { hook = handler; },
  } as unknown as FastifyInstance;
  registerJwtAuthentication(app, service, legacy);
  const request = {
    url: '/api/v1/dashboard/kpi',
    headers: { authorization: 'Bearer ' + token, 'x-permissions': 'admin:access,ai:chat' },
  } as unknown as FastifyRequest;
  await hook(request);
  return request;
}

describe('Local principal boundary', () => {
  it('preserves verified claims and refuses extra header grants', async () => {
    const request = await runHook(service.sign(account));
    const before = request.auth;
    expect(requirePermission(request, 'dashboard:read')).toMatchObject({ subject: account.id, role: 'CREATOR' });
    expect(request.auth).toBe(before);
    for (const permission of ['admin:access', 'ai:chat']) {
      expect(() => requirePermission(request, permission)).toThrow(/insufficient/i);
    }
  });

  it('denies an unverified request even if mock headers are present', () => {
    const request = { headers: { authorization: 'Bearer mock-admin-token', 'x-permissions': 'admin:access' } };
    expect(() => requirePermission(request as unknown as FastifyRequest, 'admin:access')).toThrow(/bearer/i);
  });

  it('limits fixture principals to test mode', async () => {
    await expect(runHook('mock-creator-token')).rejects.toMatchObject({ statusCode: 401 });
    const request = await runHook('mock-creator-token', true);
    expect(requirePermission(request, 'dashboard:read').subject).toBe('creator-1');
    expect(() => requirePermission(request, 'admin:access')).toThrow(/insufficient/i);
  });

  it('does not pass refresh tokens or two-part external tokens to protected routes', async () => {
    for (const token of [service.sign(account, 'refresh'), 'external.opaque']) {
      await expect(runHook(token)).rejects.toMatchObject({ statusCode: 401 });
    }
  });
});
