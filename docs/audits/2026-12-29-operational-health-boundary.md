# Operational health, readiness, cache and request log boundaries

The old public readiness and dependency health routes reported READY
or mock UP despite no verified database/gateway readiness integration.
The synthetic cache warmer also wrote mock dashboard/channel/user data
when configured outside test. Operational logging used raw request URLs
and unmatched dynamic paths, which can contain private IDs or query
parameters (including OAuth codes).

- Preserve public process liveness, but non-test /api/v1/health/ready
  now returns 503 NOT_READY. Test readiness is clearly marked
  FOUNDATION_TEST_ONLY / productionReady=false. Database and manifest
  verification are not asserted; external Core status stays
  NOT_CONFIGURED or NOT_VERIFIED. No replacement provider check or
  claim of actual database availability has been introduced.
- Public DB/gateway/cache dependency checks fail closed outside test,
  with no dependency/network request. Test DB/gateway responses explicitly
  NOT_VERIFIED; cache fixture health returns an allowlisted projection,
  strips raw dependency error strings and returns 503 for unavailable
  or thrown errors. No public Redis ping outside test.
- Synthetic cache warming configuration is disabled outside explicit
  NODE_ENV=test, and startup schedules no synthetic periodic refresh
  unless fixture mode and option are enabled. Existing real cache
  connectivity configuration is not activated or altered by this task.
- Monitoring request log and metric labels use static route templates,
  not actual URL/path values; unmatched routes use a fixed label.
  No general logging or error-stack security certification is claimed.

Five native Node 24 tests passed against actual route registration,
monitoring hook, metrics collector and cache-warming configuration
with in-memory registrars and dependency callbacks. They verify 503
readiness/monitoring, preserved liveness, zero non-test dependency
calls, redacted public cache diagnostics, route template metrics and
synthetic warm gating.

```sh
node --experimental-transform-types --import ./backend/scripts/typescript-local-resolver.mjs --test backend/scripts/operational-health-boundary.test.mjs
```

Existing Vitest assertions updated. No full Fastify HTTP/JWT build or
actual database/Redis provider test was performed. The previous npm
integrity blocker remains. Local health callbacks are fixtures, not
provider evidence. No external request, credentials, paid operation
or integration activation. Actual Core binding still NOT_VERIFIED;
22/23 targeted partial coverage remains unchanged.
