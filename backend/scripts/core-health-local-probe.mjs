// Disposable candidate transport, not mounted in any application runtime.
import { randomUUID, randomBytes } from 'node:crypto';
import { inspectCandidateSample } from './core-health-candidate-validator.mjs';

const issued = new WeakMap();
const PATH = '/api/v1/service/health/check';
const MAX = 16 * 1024;
const reject = (code) => new Error(code);

// Only freshly generated fixture credentials can be accepted by this process.
// The listener sees the bearer for its synthetic checks; no env input or I/O.
export function issueFixtureCredential() {
  const credential = Object.freeze({});
  const bearer = 'aat_svc_' + randomUUID() + '.' + randomBytes(32).toString('base64url');
  issued.set(credential, bearer);
  return { credential, bearer };
}

export function createDisposableLocalProbe({ baseUrl, credential, expectedRevision = '1.0.0' }) {
  let url;
  try { url = new URL(baseUrl); } catch { throw reject('FIXTURE_LOOPBACK_REQUIRED'); }
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port ||
      url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw reject('FIXTURE_LOOPBACK_REQUIRED');
  }
  const bearer = issued.get(credential);
  if (!bearer) throw reject('FIXTURE_CREDENTIAL_REQUIRED');
  if (typeof expectedRevision !== 'string' || !/^\d+\.\d+\.\d+(?:[-+][a-zA-Z0-9.-]+)?$/.test(expectedRevision) ||
      expectedRevision.length > 64) throw reject('FIXTURE_REVISION_REQUIRED');

  return Object.freeze({
    async check({ platformKey, correlationId = randomUUID(), requestId = randomUUID(), timeoutMs = 500 } = {}) {
      const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
      if (typeof platformKey !== 'string' || !/^SYNTHETIC_[A-Z0-9._-]{1,118}$/.test(platformKey) ||
          typeof requestId !== 'string' || !uuid.test(requestId) ||
          typeof correlationId !== 'string' || !uuid.test(correlationId) ||
          !Number.isSafeInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 5000) {
        throw reject('FIXTURE_METADATA_INVALID');
      }
      const headers = { 'content-type': 'application/json', 'x-correlation-id': correlationId };
      const body = { platformKey, contractVersion: 'v1', correlationId, requestId, timeoutMs };
      const request = { method: 'POST', path: PATH, headers, body };
      const signal = AbortSignal.timeout(timeoutMs + 1000);
      const endpoint = new URL(PATH, url);
      try {
        const response = await fetch(endpoint, { method: request.method,
          headers: { ...headers, authorization: 'Bearer ' + bearer },
          body: JSON.stringify(body), redirect: 'error', signal });
        if (![200, 503].includes(response.status)) {
          await response.body?.cancel();
          throw reject('FIXTURE_PROVIDER_REFUSED');
        }
        if (response.redirected || response.url !== endpoint.href ||
            !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '')) {
          await response.body?.cancel();
          throw reject('FIXTURE_RESPONSE_INVALID');
        }
        const length = response.headers.get('content-length');
        if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX)) {
          await response.body?.cancel();
          throw reject('FIXTURE_RESPONSE_INVALID');
        }
        if (!response.body) throw reject('FIXTURE_RESPONSE_INVALID');
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8', { fatal: true });
        let received = 0, content = '';
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            received += value.byteLength;
            if (received > MAX) throw reject('FIXTURE_RESPONSE_INVALID');
            content += decoder.decode(value, { stream: true });
          }
          content += decoder.decode();
        } finally {
          await reader.cancel().catch(() => {});
          reader.releaseLock();
        }
        let parsed;
        try { parsed = JSON.parse(content); } catch { throw reject('FIXTURE_RESPONSE_INVALID'); }
        const observation = inspectCandidateSample(request, expectedRevision, {
          status: response.status, headers: Object.fromEntries(response.headers),
          body: parsed, redirected: response.redirected
        });
        // Actual localhost fixture exchange, never an external/Core binding.
        return Object.freeze({ ...observation, networkRequestPerformed: true, transportScope: 'DISPOSABLE_LOOPBACK_ONLY' });
      } catch (error) {
        if (signal.aborted) throw reject('FIXTURE_TIMEOUT');
        // Only fixed error codes; never echo raw body, URL, bearer, or cause.
        if (['FIXTURE_PROVIDER_REFUSED', 'FIXTURE_RESPONSE_INVALID', 'SYNTHETIC_CANDIDATE_MISMATCH'].includes(error?.message)) {
          throw reject(error.message);
        }
        throw reject('FIXTURE_TRANSPORT_FAILED');
      }
    }
  });
}
