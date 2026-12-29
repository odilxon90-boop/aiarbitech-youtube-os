import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inspectCandidateSample } from './core-health-candidate-validator.mjs';
import { createRequestMetadata, MockGlobalEcosystemApiClient }
  from '../src/integrations/global-ecosystem/mock-adapter.ts';

const read = (path) => readFileSync(new URL(path, import.meta.url));
const parse = (path) => JSON.parse(read(path));
const fixture = parse('../../contracts/api/fixtures/core-health-candidate.v1.json');
const evaluate = (request = fixture.request, response = fixture.responses[0], revision = fixture.expectedContractRevision) =>
  inspectCandidateSample(request, revision, response);
const mismatch = (fn) => assert.throws(fn, { message: 'SYNTHETIC_CANDIDATE_MISMATCH' });
const blobHash = (bytes) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');

test('consumer contract and passport stay independently owned and explicitly unverified', () => {
  const contractFile = '../../contracts/api/global-ecosystem-api.v1.json';
  const passportFile = '../../governance/platform-passport.v1.json';
  assert.equal(blobHash(read(contractFile)), '28ef26b9cc8ac7ac946bdeeb04540404ce8f4787');
  assert.equal(blobHash(read(passportFile)), '04a8a7b80c19a975429975880dcb565c68387427');
  const contract = parse(contractFile), passport = parse(passportFile);
  assert.equal(contract.status, 'NOT_VERIFIED');
  assert.equal(contract.transport, 'HTTPS');
  assert.equal(contract.databaseAccess, 'PROHIBITED');
  assert.equal(contract.authentication, 'SERVICE_TO_SERVICE_REQUIRED');
  assert.equal(contract.authorization, 'CAPABILITY_SCOPED_REQUIRED');
  assert.ok(contract.operations.includes('health.check'));
  assert.deepEqual(contract.requiredMetadata, ['contractVersion', 'correlationId', 'requestId', 'timeoutMs']);
  assert.equal(passport.platformId, 'PLATFORM_YOUTUBE_OS');
  assert.equal(passport.compatibility, 'NOT_VERIFIED');
  assert.equal(passport.enterpriseRegistrationId, 'NOT_ASSIGNED');
  assert.equal(passport.serviceRegistryId, 'NOT_ASSIGNED');
  assert.equal(passport.globalDatabaseAccess, 'PROHIBITED');
  assert.equal(passport.crossPlatformDatabaseAccess, 'PROHIBITED');
});

test('pinned sample accepts ready and not-ready offline without asserting platform availability', () => {
  assert.equal(fixture.fixtureKind, 'OFFLINE_SYNTHETIC_CANDIDATE');
  assert.equal(fixture.compatibility, 'NOT_VERIFIED');
  assert.deepEqual(fixture.responses.map(response => evaluate(fixture.request, response)), [
    { candidateObservation: 'ready', compatibility: 'NOT_VERIFIED', syntheticOnly: true,
      networkRequestPerformed: false, externalIntegrationVerified: false, enterpriseRegistrationVerified: false },
    { candidateObservation: 'not_ready', compatibility: 'NOT_VERIFIED', syntheticOnly: true,
      networkRequestPerformed: false, externalIntegrationVerified: false, enterpriseRegistrationVerified: false },
  ]);
});

test('rejects public health substitution, real identity, authorization material and malformed metadata', () => {
  for (const mutate of [
    r => { r.method = 'GET'; },
    r => { r.path = '/api/v1/health/ready'; },
    r => { r.body.platformKey = 'PLATFORM_YOUTUBE_OS'; },
    r => { r.headers.Authorization = 'fixture-do-not-log'; },
    r => { r.body.contractVersion = 'v2'; },
    r => { r.body.requestId = 'not-a-uuid'; },
    r => { r.headers['x-correlation-id'] = 'wrong'; },
    r => { r.body.timeoutMs = 99; },
    r => { r.body.timeoutMs = 5001; },
    r => { r.body.timeoutMs = '1000'; },
  ]) {
    const request = structuredClone(fixture.request);
    mutate(request);
    mismatch(() => evaluate(request));
  }
  mismatch(() => evaluate(fixture.request, fixture.responses[0], 'latest'));
});

test('rejects response receipt mismatch, false verification, invalid status and oversized envelope', () => {
  for (const mutate of [
    r => { r.status = 401; },
    r => { r.status = 503; },
    r => { r.redirected = true; },
    r => { r.headers['content-type'] = 'text/html'; },
    r => { r.headers['x-correlation-id'] = 'wrong'; },
    r => { r.body.data.platformKey = 'SYNTHETIC_DIFFERENT'; },
    r => { r.body.data.capability = 'identity.verify'; },
    r => { r.body.data.syntheticOnly = false; },
    r => { r.body.data.externalIntegrationVerified = true; },
    r => { r.body.data.enterpriseRegistrationVerified = true; },
    r => { r.body.meta.contractRevision = '2.0.0'; },
    r => { r.body.meta.contractVersion = 'v2'; },
    r => { r.body.meta.requestId = 'wrong'; },
    r => { r.body.meta.correlationId = 'wrong'; },
    r => { r.body.meta.timeoutMs = 1001; },
    r => { r.body.meta.timeoutMs = 0; },
    r => { r.body.meta.idempotencyApplied = true; },
    r => { r.body.data.padding = 'x'.repeat(17 * 1024); },
  ]) {
    const response = structuredClone(fixture.responses[0]);
    mutate(response);
    mismatch(() => evaluate(fixture.request, response));
  }
});

test('actual mock adapter refuses every business capability and credential even when configured', async () => {
  const originalFetch = globalThis.fetch;
  let transportCalls = 0;
  globalThis.fetch = async () => { transportCalls++; throw new Error('UNEXPECTED_TRANSPORT'); };
  try {
    for (const configured of [false, true]) {
      const client = new MockGlobalEcosystemApiClient(configured);
      const metadata = createRequestMetadata({
        GLOBAL_ECOSYSTEM_TIMEOUT_MS: 1000, GLOBAL_ECOSYSTEM_MAX_RETRIES: 0
      }, fixture.request.body.correlationId, 'offline-fixture-id');
      const status = configured ? 'NOT_VERIFIED' : 'NOT_CONFIGURED';
      const failures = await Promise.all([
        client.authenticator.getCredential(metadata),
        client.verifyIdentity({ subjectId: 'candidate', metadata }),
        client.verifyEntitlement({ subjectId: 'candidate', capability: 'health.check', metadata }),
        client.requestAICore({ operation: 'candidate', input: {}, metadata }),
        client.requestWorkflow({ workflowKey: 'candidate', input: {}, metadata }),
        client.submitAuditEvent({ eventType: 'candidate', occurredAt: '2026-12-29T00:00:00Z', payload: {}, metadata }),
        client.requestNotification({ recipientId: 'candidate', templateKey: 'candidate', variables: {}, metadata }),
        client.queryBillingSubscription({ subjectId: 'candidate', metadata }),
      ]);
      assert.equal(client.performsNetworkRequests, false);
      for (const result of failures) {
        assert.equal(result.ok, false);
        assert.equal(result.error.code, status);
        assert.equal(result.error.retryable, false);
        assert.equal(result.error.correlationId, metadata.correlationId);
      }
      const health = await client.checkHealth(metadata);
      assert.equal(health.ok, true);
      assert.equal(health.value.status, configured ? 'UNAVAILABLE' : 'NOT_CONFIGURED');
      const compatibility = await client.checkCompatibility(metadata);
      assert.equal(compatibility.ok, true);
      assert.equal(compatibility.value.status, status);
      assert.deepEqual(compatibility.value.capabilities, []);
    }
    assert.equal(transportCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('actual pinned portable Core fixture agrees with consumer inspector and keeps all acceptance gates closed', () => {
  const path = '../../contracts/api/fixtures/core-health-provider-reference.v1.json';
  assert.equal(blobHash(read(path)), '4f1c556c5e6369f1cd418163b649436e579ed132');
  const provider = parse(path);
  assert.equal(provider.status, 'CANDIDATE_NOT_VERIFIED');
  assert.equal(provider.scope, 'SYNTHETIC_ONLY');
  assert.equal(provider.transport.authentication, 'DISPOSABLE_BINDING_SCOPED_BEARER');
  assert.equal(provider.transport.redirect, 'error');
  assert.equal(provider.acceptanceGates.authenticatedConsumerToProviderTest, 'REQUIRED');
  assert.equal(provider.acceptanceGates.approvedPlatformPassport, 'REQUIRED');
  assert.equal(provider.acceptanceGates.reviewedExactBindingRevision, 'REQUIRED');
  assert.equal(provider.acceptanceGates.actualCredentialLifecycle, 'REQUIRED');
  assert.equal(provider.acceptanceGates.externalHttpsDeployment, 'REQUIRED');
  assert.equal(provider.acceptanceGates.enterpriseRegistrationVerified, false);
  assert.equal(provider.acceptanceGates.externalIntegrationVerified, false);

  // The portable source is body/status only; the headers here are synthetic
  // expectations, not a captured provider HTTP exchange.
  const headers = { 'content-type': provider.transport.contentType,
    'x-correlation-id': provider.request.correlationId };
  const req = { method: provider.transport.method, path: provider.transport.path,
    headers, body: provider.request };
  const result = evaluate(req, { status: provider.readyResponse.httpStatus,
    headers, body: provider.readyResponse.body });
  assert.equal(result.candidateObservation, 'ready');
  assert.equal(result.compatibility, 'NOT_VERIFIED');
  assert.equal(result.networkRequestPerformed, false);

  // Core fixture gives the not-ready status, not a complete receipt.
  // Shape a consumer-side sample from the ready envelope for the second case.
  const body = structuredClone(provider.readyResponse.body);
  body.data.status = provider.notReadyResponse.status;
  const notReady = evaluate(req, { status: provider.notReadyResponse.httpStatus, headers, body });
  assert.equal(notReady.candidateObservation, 'not_ready');
  assert.equal(notReady.compatibility, 'NOT_VERIFIED');
});
