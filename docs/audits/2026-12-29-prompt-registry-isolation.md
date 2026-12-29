# Prompt registry partial conformance — 2026-12-29
The prior local prompt fixture was shared across application instances, permitted unconstrained runtime inputs and returned synthetic performance as if the same service were available outside testing. The central ecosystem remains authoritative for real prompt registration and activation.

- Mock fixture access exists only when explicitly registered in test mode; normal runtime requests fail closed with 503 after permission enforcement until the authorized registry exists.
- Each test app has independent fixtures; new IDs are unique, input is strict and bounded, prior versions are retained and defensive clones returned. Missing IDs return 404. Mock capacity is bounded. No AI model invocation, measured real performance or durable global prompt mutation occurs.
- Three targeted suites / 14 tests, local Node 24 TypeScript check and backend build passed. Regression tests include per-app isolation and IDs, invalid payload rejection, version history, and disabled registry outside test mode.
- Real Core binding, authorized prompt review/version governance, metrics and UI data integration remain open.
