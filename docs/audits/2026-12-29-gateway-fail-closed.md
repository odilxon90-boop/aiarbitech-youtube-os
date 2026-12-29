# Legacy Integration Gateway — verified status and isolated fixtures

The mounted gateway previously reported ACTIVE, returned SUCCESS even
for wallet/payment, and kept shared mutable log state across app
instances and owners. No actual Core service binding was verified.
This checkpoint fixes that unsafe behavior without asserting that a
provider is available or adding any external transport.

- All five routes retain their existing authenticated gateway:access
  permission. Status now returns DEGRADED / NOT_VERIFIED, external false,
  retry disabled and circuit open. Registry, calls, logs and health
  fail closed with 503 outside NODE_ENV=test. Direct service access is
  fail closed by default.
- Explicit test-only call receipts are SIMULATED, unique, and marked
  mockOnly with no external request. Financial wallet and payment
  operations refuse even in fixture mode. Unknown endpoint returns 404.
  Existing synthetic availability/registry indicators are test-only,
  labelled in the response envelope, not measured health or real
  rate-limit enforcement.
- Each authenticated subject's new test logs are isolated per service
  instance. Shared seeds are copied; returns are defensive copies.
  Retain the latest 50 records per owner; cap fixture state at 100
  owners and refuse new writes at capacity rather than silently
  evicting existing logs. No durable audit storage claim.
- Existing backend Vitest expectations updated for truthful statuses.
  The earlier local HTTP positive receipt test now requests 3000ms
  within its existing 100–5000ms contract to accommodate CI scheduling
  under aggregate concurrent load; actual client bounds and the
  deliberate stalled-response 100ms timeout case are unchanged.

Four native tests passed against actual TypeScript service and five
registered in-memory route handlers:

```sh
node --experimental-transform-types --import ./backend/scripts/typescript-local-resolver.mjs --test backend/scripts/gateway-boundary.test.mjs
```

No Fastify HTTP/auth integration or full dependency build was run.
No payment, network provider, credential issue, tariff, external AI or
real registration. The original 23 requirement IDs remain unchanged;
targeted partial evidence is still 22/23, actual Core binding remains open.
