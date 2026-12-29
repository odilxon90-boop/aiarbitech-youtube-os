# Disposable YouTube health contract transport rehearsal

**NOT_VERIFIED.** This is a consumer-side integration rehearsal, not an
approved Core binding or a localhost deployment of the Core provider.
The previous [offline candidate](2026-12-29-core-health-offline-candidate.md)
and exact provider JSON pin are retained; gap #2 remains open and
targeted partial coverage remains 22/23.

Two Node scripts implement a test-only independently written consumer
transport and disposable synthetic listener. No application runtime
adapter, Core code, passport or registry changes. The probe accepts only
HTTP loopback IPv4, an explicitly supplied local listener port and a
fresh, process-issued synthetic credential object. It never reads env
credentials and rejects non-synthetic platform IDs, malformed metadata,
URLs with credentials/query/path, and unsupported destinations before
transport. Test credentials use the candidate bearer shape, exist only
in memory, and are not approved or issued by Core.

The local HTTP path is POST /api/v1/service/health/check with correlation
header, request ID, protocol v1, bounded timeout and the fixture's
example semantic revision 1.0.0 (not assigned). Both successful and
not-ready HTTP readings must match the independent candidate envelope;
the client restricts redirect, final URL, JSON type, body size, response
metadata and deadline. The listener enforces the fixture's static
identity and bearer, and simulates replay refusal and authorization
failure. There is no claim of real provider credential lifecycle.
Errors omit response bytes, credential, and URLs.

The returned networkRequestPerformed flag is true **only** for an
actual synthetic loopback response; transportScope is
DISPOSABLE_LOOPBACK_ONLY. Compatibility remains NOT_VERIFIED and
externalIntegrationVerified/enterpriseRegistrationVerified remain false.

## Test

From repository root, Node 24:

```sh
node --test backend/scripts/core-health-local-probe.test.mjs
```

Six tests passed with real loopback HTTP: 200/503 receipt parity,
pre-network refusal, simulated 401 and 409 replay, independent semantic
revision/request mismatch, redirect and oversized body refusal, and
bounded stalled response. The listener binds 127.0.0.1 on a disposable
ephemeral port, then closes all connections on cleanup.

Actual provider service smoke, reviewed passport/scoped binding and
credential issuance/rotation/revocation/expiry, production HTTPS, real
authorization and audit evidence, full dependency build remain open.
The real MockGlobalEcosystemApiClient and placeholder remain fail-closed.
No deployment, registration, payment, or external calls.
