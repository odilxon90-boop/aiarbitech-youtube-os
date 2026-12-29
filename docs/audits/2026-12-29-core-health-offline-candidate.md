# Independent Core health candidate fixture (REQ-010, gap #2)

**Status: NOT_VERIFIED.** This is a test-only consumer-side fixture, not
an operational adapter, an authoritative Core API contract, or
provider-side conformance. The 22/23 targeted partial coverage
classification does not change: gap #2 actual binding stays open.

## Pinned evidence and scope

- Core private work branch commit
  [ba1d584197ac6ac95b9da5292ada3cdd9db18dd6](https://github.com/odilxon90-boop/aiarbitech-global-ecosystem/commit/ba1d584197ac6ac95b9da5292ada3cdd9db18dd6):
  candidate SDK blob `810743c4cbb061d7d7bc6284f219a0082c8f49a4c`,
  SDK tests blob `16bcf903d31c7aca46397f8ca6ad00c221ddf441`,
  and [scoped health checkpoint](https://github.com/odilxon90-boop/aiarbitech-global-ecosystem/blob/ba1d584197ac6ac95b9da5292ada3cdd9db18dd6/docs/continuity/SCOPED_SERVICE_HEALTH_SDK_CHECKPOINT.md).
- YouTube OS work branch parent
  [1bf4f4570ba3293980b13ed98236d30f7c4437f2](https://github.com/odilxon90-boop/aiarbitech-youtube-os/commit/1bf4f4570ba3293980b13ed98236d30f7c4437f2):
  original Core API placeholder and platform passport unchanged;
  IDs not assigned, compatibility NOT_VERIFIED, no direct database access.
- [Independent fixture](../../contracts/api/fixtures/core-health-candidate.v1.json)
  models the candidate service POST route, exact v1 protocol, example
  semantic revision 1.0.0 (as in the pinned SDK test, not an assigned
  binding), synthetic namespace, matching correlation header/request IDs,
  bounded timeout and 200/503 receipt parity. It carries **no bearer
  token or network endpoint**.
- The independent offline validator/test suite rejects public readiness
  substitution, real YouTube identity, authorization headers, malformed
  metadata, inconsistent response status/scope/revision/request IDs,
  oversized/non-JSON sample, redirects and false verification flags.
  A valid fixture produces only an offline candidate observation; it
  cannot set readiness, compatibility, registration, or external flags.
- Actual mock adapter is separately exercised with configuration absent
  and present: all seven business capabilities and credentials fail
  closed, compatibility remains NOT_CONFIGURED/NOT_VERIFIED, health
  remains NOT_CONFIGURED/UNAVAILABLE, and no fetch is performed. No
  provider runtime source copied, imported, or used by the consumer.

## Run

From repository root with Node 24:

```sh
node --experimental-transform-types --import ./backend/scripts/typescript-local-resolver.mjs --test backend/scripts/core-health-candidate.test.mjs
```

Five tests passed locally, including table-driven negative samples and
actual native TypeScript consumer mock calls. This run did not execute
the provider, HTTP listener, Fastify authentication pipeline, live
registration, credential/replay lifecycle, or full dependency build.
Existing npm tarball integrity blocker remains.

## Acceptance gates, not yet executed

1. Independently reviewed actual platform passport, requested capability,
   published contract semantic revision, and exact scoped service binding;
   assigned registry IDs and approved service identity.
2. Verify consumer authority, HTTPS environment and scope/token lifecycle
   without storing secrets in fixture, source, or reports. First run a
   disposable Core/provider with the actual consumer contract adapter.
3. Check successful and not-ready responses, wrong/missing/revoked/expired
   credentials, scope denial, wrong version, request replay, timeout and
   credential rotation against the provider. Verify audit evidence,
   provider/consumer boundaries and shared contract version.
4. Only after independent approval and actual evidence reconsider
   NOT_VERIFIED status. Other Core capabilities remain separate gates.

No main merge, deployment, registration, actual API call, credentials,
financial activity or MCN activation.

### Cross-repository portable fixture check

The exact JSON bytes from Core commit
[f4d7dba039b92b34cd7911767f6b185e1490f683](https://github.com/odilxon90-boop/aiarbitech-global-ecosystem/blob/f4d7dba039b92b34cd7911767f6b185e1490f683/packages/platform-health-sdk/fixtures/health-check.v1.synthetic.json)
are preserved as a test-only reference, blob
`4f1c556c5e6369f1cd418163b649436e579ed132`. The sixth native test
checks its hash and open acceptance gates and passes its ready envelope
through the independent consumer inspector. The source contains only a
status declaration for not-ready, so the consumer constructs that
sample from the ready envelope. Synthetic response headers are
expectations, not actual captured HTTP metadata. No provider execution,
runtime source import or registration is implied. Six native tests
passed after adding this cross-reference.
