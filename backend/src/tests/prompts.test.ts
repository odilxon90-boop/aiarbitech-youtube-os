import { afterEach, describe, expect, it } from 'vitest';
import { buildApp, NoopLogger } from '../app/server.js';
import { loadEnvironment } from '../config/environment.js';
const config = loadEnvironment({ NODE_ENV: 'test', DATABASE_URL: 'postgresql://localhost:5432/youtube_os' });
const headers = { authorization: 'Bearer mock-token', 'x-permissions': 'prompts:access' }; const apps: Awaited<ReturnType<typeof buildApp>>[] = [];
afterEach(async () => Promise.all(apps.splice(0).map((app) => app.close()))); async function createApp() { const app = await buildApp({ config, logger: new NoopLogger() }); apps.push(app); return app; }
const payload = { name: 'Mock prompt', content: 'Write a mock outline.', model: 'gpt-4', temperature: 0.5, maxTokens: 512 };
describe('Prompt Registry API', () => {
  it('requires authentication and prompts:access', async () => { const app = await createApp(); expect((await app.inject({ method: 'GET', url: '/api/v1/prompts' })).statusCode).toBe(401); expect((await app.inject({ method: 'GET', url: '/api/v1/prompts', headers: { authorization: 'Bearer token' } })).statusCode).toBe(403); });
  it('lists prompt versions and performance', async () => { const app = await createApp(); const [list, performance] = await Promise.all([app.inject({ method: 'GET', url: '/api/v1/prompts', headers }), app.inject({ method: 'GET', url: '/api/v1/prompts/performance', headers })]); expect(list.json().data.length).toBeGreaterThanOrEqual(10); expect(list.json().data[0].versions).toHaveLength(3); expect(performance.json().data[0].performance).toHaveProperty('successRatePercent'); });
  it('supports mock prompt CRUD', async () => { const app = await createApp(); const created = await app.inject({ method: 'POST', url: '/api/v1/prompts', headers, payload }); const id = created.json().data.id; const updated = await app.inject({ method: 'PUT', url: `/api/v1/prompts/${id}`, headers, payload: { ...payload, name: 'Updated mock prompt' } }); const fetched = await app.inject({ method: 'GET', url: `/api/v1/prompts/${id}`, headers }); const deleted = await app.inject({ method: 'DELETE', url: `/api/v1/prompts/${id}`, headers }); expect(updated.json().data.versions).toHaveLength(2); expect(fetched.json().data.name).toBe('Updated mock prompt'); expect(deleted.json().data.deleted).toBe(true); });
});

describe('Prompt Registry safety boundaries', () => {
  it('isolates fixture mutations to one application and prevents collisions', async () => {
    const a = await createApp();
    const b = await createApp();
    const [first, second] = await Promise.all([
      a.inject({ method: 'POST', url: '/api/v1/prompts', headers, payload }),
      b.inject({ method: 'POST', url: '/api/v1/prompts', headers, payload }),
    ]);
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    const id = first.json().data.id;
    expect(id).not.toBe(second.json().data.id);
    expect((await b.inject({ method: 'GET', url: `/api/v1/prompts/${id}`, headers })).statusCode).toBe(404);
  });

  it('rejects invalid input and preserves previous versions', async () => {
    const app = await createApp();
    for (const invalid of [{ ...payload, temperature: 8 }, { ...payload, maxTokens: 0 }, { ...payload, content: '' }, { ...payload, id: 'prompt-01' }]) {
      const response = await app.inject({ method: 'POST', url: '/api/v1/prompts', headers, payload: invalid });
      expect(response.statusCode).toBe(400);
    }
    const created = await app.inject({ method: 'POST', url: '/api/v1/prompts', headers, payload });
    const id = created.json().data.id;
    const updated = await app.inject({ method: 'PUT', url: `/api/v1/prompts/${id}`, headers, payload: { ...payload, content: 'Updated content' } });
    expect(updated.json().data.versions.map((v: { content: string }) => v.content)).toEqual([payload.content, 'Updated content']);
    const missing = await app.inject({ method: 'DELETE', url: '/api/v1/prompts/nonexistent', headers });
    expect(missing.statusCode).toBe(404);
  });

  it('fails closed outside test mode without an authoritative registry', async () => {
    const { PromptService } = await import('../prompt-registry/prompt-service.js');
    const service = new PromptService();
    expect(() => service.list()).toThrow(/not connected/);
    expect(() => service.performance()).toThrow(/not connected/);
    expect(() => service.create(payload)).toThrow(/not connected/);
  });
});
