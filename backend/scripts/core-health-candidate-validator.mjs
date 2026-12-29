// Offline fixture inspector only. No transport, credentials, provider imports,
// registry changes, or runtime adapter wiring. A valid sample is still NOT_VERIFIED.
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const revision = /^\d+\.\d+\.\d+(?:[-+][a-zA-Z0-9.-]+)?$/;
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const jsonType = (v) => typeof v === 'string' && /^application\/json(?:\s*;|$)/i.test(v);
function requireSample(condition) {
  // Deliberately exclude received body, headers, IDs, and possible credentials.
  if (!condition) throw new Error('SYNTHETIC_CANDIDATE_MISMATCH');
}
export function inspectCandidateSample(request, expectedRevision, response) {
  requireSample(plain(request) && plain(request.headers) && plain(request.body));
  const req = request.body;
  requireSample(request.method === 'POST' && request.path === '/api/v1/service/health/check');
  requireSample(jsonType(request.headers['content-type']) &&
    !Object.keys(request.headers).some((key) => key.toLowerCase() === 'authorization'));
  requireSample(typeof req.platformKey === 'string' &&
    /^SYNTHETIC_[A-Z0-9._-]{1,118}$/.test(req.platformKey));
  requireSample(req.contractVersion === 'v1' && typeof expectedRevision === 'string' &&
    expectedRevision.length <= 64 && revision.test(expectedRevision));
  requireSample(typeof req.requestId === 'string' && uuid.test(req.requestId) &&
    typeof req.correlationId === 'string' && uuid.test(req.correlationId) &&
    request.headers['x-correlation-id'] === req.correlationId);
  requireSample(Number.isSafeInteger(req.timeoutMs) && req.timeoutMs >= 100 && req.timeoutMs <= 5000);
  requireSample(plain(response) && plain(response.headers) && plain(response.body) &&
    [200, 503].includes(response.status) && !response.redirected);
  requireSample(jsonType(response.headers['content-type']) &&
    response.headers['x-correlation-id'] === req.correlationId);
  requireSample(Buffer.byteLength(JSON.stringify(response.body), 'utf8') <= 16 * 1024);
  const { data, meta } = response.body;
  requireSample(plain(data) && plain(meta));
  requireSample(data.status === (response.status === 200 ? 'ready' : 'not_ready') &&
    data.platformKey === req.platformKey && data.capability === 'health.check' &&
    data.syntheticOnly === true && data.externalIntegrationVerified === false &&
    data.enterpriseRegistrationVerified === false);
  requireSample(meta.contractVersion === 'v1' && meta.contractRevision === expectedRevision &&
    meta.requestId === req.requestId && meta.correlationId === req.correlationId &&
    Number.isSafeInteger(meta.timeoutMs) && meta.timeoutMs >= 1 &&
    meta.timeoutMs <= req.timeoutMs && meta.idempotencyApplied === false);
  return Object.freeze({
    candidateObservation: data.status,
    compatibility: 'NOT_VERIFIED',
    syntheticOnly: true,
    networkRequestPerformed: false,
    externalIntegrationVerified: false,
    enterpriseRegistrationVerified: false
  });
}
