import Fastify from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp, NoopLogger } from '../app/server.js';
import { loadEnvironment } from '../config/environment.js';
import { cacheDelete, cacheSet } from '../cache/redis-client.js';
import { getCacheConfigs, registerCacheMiddleware as registerLegacyCache, registerCustomCacheConfig } from '../cache/cache-middleware.js';

const config = loadEnvironment({ NODE_ENV: 'test', DATABASE_URL: 'postgresql://localhost:5432/youtube_os' });
const apps: ReturnType<typeof Fastify>[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  await cacheDelete('cache:admin:stats');
});

async function createApp() {
  const app = await buildApp({ config, logger: new NoopLogger() });
  apps.push(app);
  return app;
}

describe('API cache isolation', () => {
  it('prevents API response reuse even after a successful authorized request', async () => {
    const app = await createApp();
    const response = await app.inject({ method: 'GET', url: '/api/v1/quality/score/video-aurora', headers: { authorization: 'Bearer mock', 'x-permissions': 'quality:read' } });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const unauthorized = await app.inject({ method: 'GET', url: '/api/v1/quality/score/video-aurora' });
    expect(unauthorized.statusCode).toBe(401);
    expect(unauthorized.headers['cache-control']).toBe('no-store');
  });

  it('never returns a legacy pre-auth cache entry, even if the compatibility adapter is registered first', async () => {
    const app = Fastify();
    apps.push(app);
    registerLegacyCache(app);
    app.addHook('onRequest', async (request, reply) => {
      if (request.headers.authorization !== 'Bearer synthetic-admin') {
        return reply.code(401).send({ error: 'Unauthorized' });
      }
    });
    let handled = 0;
    app.get('/api/v1/admin/stats', async () => ({ fresh: ++handled }));
    await cacheSet('cache:admin:stats', { private: 'synthetic-stale-value' }, 60);
    const denied = await app.inject('/api/v1/admin/stats');
    expect(denied.statusCode).toBe(401);
    expect(denied.headers['cache-control']).toBe('no-store');
    expect(denied.body).not.toContain('synthetic-stale-value');
    const allowed = await app.inject({ url: '/api/v1/admin/stats', headers: { authorization: 'Bearer synthetic-admin' } });
    expect(allowed.json()).toEqual({ fresh: 1 });
    expect(allowed.headers['x-cache']).toBeUndefined();
    expect(allowed.headers['cache-control']).toBe('no-store');
  });

  it('cannot register custom automatic API caches', () => {
    expect(() => registerCustomCacheConfig('GET /api/v1/admin/stats', { key: () => 'shared', ttl: 60 })).toThrow(/disabled/);
    expect(getCacheConfigs()).toEqual({});
  });
});
