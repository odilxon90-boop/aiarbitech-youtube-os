import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { issueFixtureCredential, createDisposableLocalProbe } from './core-health-local-probe.mjs';

const platformKey = 'SYNTHETIC_YOUTUBE_LOOPBACK';
async function withListener(fixture, run) {
  const { credential, bearer } = issueFixtureCredential();
  let received = 0;
  const seen = new Set();
  const server = createServer(async (req, res) => {
    received++;
    let bytes = '';
    for await (const chunk of req) bytes += chunk;
    const body = JSON.parse(bytes);
    const view = { req, res, body, bearer, seen };
    if (req.method !== 'POST' || req.url !== '/api/v1/service/health/check' ||
        req.headers.authorization !== 'Bearer ' + bearer ||
        req.headers['x-correlation-id'] !== body.correlationId ||
        body.platformKey !== platformKey || body.contractVersion !== 'v1') {
      res.writeHead(403).end();
      return;
    }
    if (seen.has(body.requestId)) { res.writeHead(409).end(); return; }
    seen.add(body.requestId);
    fixture(view);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const baseUrl = 'http://127.0.0.1:' + server.address().port + '/';
  try {
    await run({ probe: createDisposableLocalProbe({ baseUrl, credential }), baseUrl, credential,
      calls: () => received, bearer });
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}
function reply({ res, body }, { status = 200, modify = x => x, headers = {} } = {}) {
  const envelope = {
    data: { status: status === 200 ? 'ready' : 'not_ready', platformKey: body.platformKey,
      capability: 'health.check', syntheticOnly: true, externalIntegrationVerified: false,
      enterpriseRegistrationVerified: false },
    meta: { contractVersion: 'v1', contractRevision: '1.0.0', requestId: body.requestId,
      correlationId: body.correlationId, timeoutMs: body.timeoutMs, idempotencyApplied: false }
  };
  res.writeHead(status, { 'content-type': 'application/json', 'x-correlation-id': body.correlationId, ...headers });
  res.end(JSON.stringify(modify(envelope)));
}

test('actual disposable HTTP exchange accepts ready and not-ready without external verification', async () => {
  await withListener(view => reply(view, { status: view.seen.size === 1 ? 200 : 503 }), async ({ probe, calls }) => {
    // Positive receipts allow CI scheduling headroom within the existing 5000ms contract.
    const r1 = await probe.check({ platformKey, timeoutMs: 3000 });
    const r2 = await probe.check({ platformKey, timeoutMs: 3000 });
    assert.equal(r1.candidateObservation, 'ready');
    assert.equal(r2.candidateObservation, 'not_ready');
    for (const result of [r1, r2]) {
      assert.equal(result.compatibility, 'NOT_VERIFIED');
      assert.equal(result.externalIntegrationVerified, false);
      assert.equal(result.enterpriseRegistrationVerified, false);
      assert.equal(result.networkRequestPerformed, true);
      assert.equal(result.transportScope, 'DISPOSABLE_LOOPBACK_ONLY');
    }
    assert.equal(calls(), 2);
  });
});

test('refuses non-loopback URL, non-fixture credential, malformed scope before any network', async () => {
  await withListener(view => reply(view), async ({ probe, baseUrl, credential, calls }) => {
    for (const url of ['https://example.test/', 'http://localhost:8000/', 'http://127.0.0.1:8000/wrong',
      'http://127.0.0.1:8000/?p=x', 'http://user@127.0.0.1:8000/']) {
      assert.throws(() => createDisposableLocalProbe({ baseUrl: url, credential }), /LOOPBACK_REQUIRED/);
    }
    assert.throws(() => createDisposableLocalProbe({ baseUrl, credential: {} }), /CREDENTIAL_REQUIRED/);
    for (const input of [{ platformKey: 'PLATFORM_YOUTUBE_OS' }, { platformKey, timeoutMs: 99 },
      { platformKey, requestId: 92 }, { platformKey, correlationId: 'bad' }]) {
      await assert.rejects(() => probe.check(input), /METADATA_INVALID/);
    }
    assert.equal(calls(), 0);
  });
});

test('fixture refusal and replay response fail closed; no credential in result or error', async () => {
  await withListener(view => {
    if (view.seen.size === 1) reply(view);
    else view.res.writeHead(401).end(view.bearer);
  }, async ({ probe, bearer }) => {
    const requestId = 'd8ff97c0-952b-4670-9522-e2a8987a8d8b';
    assert.ok(!JSON.stringify(await probe.check({ platformKey, requestId })).includes(bearer));
    await assert.rejects(() => probe.check({ platformKey, requestId }),
      error => error.message === 'FIXTURE_PROVIDER_REFUSED' && !error.message.includes(bearer));
    await assert.rejects(() => probe.check({ platformKey }),
      error => error.message === 'FIXTURE_PROVIDER_REFUSED' && !error.message.includes(bearer));
  });
});

test('mismatched metadata and wrong semantic revision cannot produce readiness', async () => {
  await withListener(view => reply(view, { modify: p => ({ ...p, meta: { ...p.meta,
    contractRevision: view.seen.size === 1 ? '2.0.0' : '1.0.0',
    requestId: view.seen.size === 1 ? p.meta.requestId : 'wrong' } }) }),
    async ({ probe }) => {
      for (let i = 0; i < 2; i++) await assert.rejects(() => probe.check({ platformKey }), /CANDIDATE_MISMATCH/);
    });
});

test('redirect and unbounded body refused without following alternate endpoint', async () => {
  await withListener(view => {
    if (view.seen.size === 1) view.res.writeHead(307, { location: '/alternate' }).end();
    else {
      view.res.writeHead(200, { 'content-type': 'application/json', 'x-correlation-id': view.body.correlationId });
      view.res.end('x'.repeat(17 * 1024));
    }
  }, async ({ probe, calls }) => {
    await assert.rejects(() => probe.check({ platformKey }), /TRANSPORT_FAILED/);
    await assert.rejects(() => probe.check({ platformKey }), /RESPONSE_INVALID/);
    assert.equal(calls(), 2);
  });
});

test('stalled response body is bounded by local request deadline', async () => {
  await withListener(view => {
    view.res.writeHead(200, { 'content-type': 'application/json', 'x-correlation-id': view.body.correlationId });
    view.res.write('{');
  }, async ({ probe }) => {
    const start = Date.now();
    await assert.rejects(() => probe.check({ platformKey, timeoutMs: 100 }), /FIXTURE_TIMEOUT/);
    assert.ok(Date.now() - start < 4000);
  });
});
