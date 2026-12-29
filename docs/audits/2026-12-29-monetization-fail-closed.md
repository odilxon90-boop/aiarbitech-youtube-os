# Monetization boundary — financial fixtures cannot become live settlement

The legacy mounted monetization routes returned synthetic balances and
"approved" sandbox payouts without distinguishing the app's runtime
environment. The old unused revenue distributor also encoded a 50/50
policy despite the later owner instruction to plan 70/30 only after
official approval. These are now fail-closed in the private work branch.

- Runtime route registration only enables monetization fixtures when
  NODE_ENV=test. All three handlers authenticate first, then deny non-test
  reads or mutations with MCN_SETTLEMENT_NOT_VERIFIED, regardless of
  supplied input. Default direct service access is also disabled.
- The obsolete revenue distribution function explicitly refuses
  allocation. No new 70/30 settlement, financial account, provider
  connection, tariff, or approved MCN claim is implemented.
- The test environment uses only local sandbox adapters, instantiated
  internally rather than permitting unreviewed adapter injection.
  Every sandbox withdrawal and status is explicitly labelled; no
  external network request or money movement occurs. The existing
  two-factor boolean is only a fixture, not a real identity verification.
- State is confined to each app and authenticated owner. History and
  audit objects are cloned before returning. Concurrent fixture
  decisions are serialized, preventing the prior daily-limit race.
  A full 500-record store refuses further writes without discarding
  limit history. Request shape is validated; caller-supplied owner is
  ignored in favor of authenticated subject.

Five native Node 24 tests pass for actual TypeScript service and all
three registered route handlers via in-memory route registration.
The tests cover auth-first fail-closed runtime, isolation, defensive
copies, concurrency, invalid input, owner spoofing and bounded storage.
Existing full Fastify/Vitest test assertions were updated to reject the
obsolete split; full dependency build and actual HTTP/JWT pipeline
remain unverified (previous dependency integrity blocker). No actual
money, KYC/AML, settlement, provider credentials, MCN, or production
activation was performed.

The 23 original gap IDs remain intact; this is distinct supporting
financial-safety evidence, not closure of gap #2 or a production
readiness claim. Targeted partial evidence remains 22/23.
