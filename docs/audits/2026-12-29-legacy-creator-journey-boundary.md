# Legacy Creator and Journey endpoints: fixture-only boundary

The main Dashboard and Analytics routes already gate synthetic data, but
three legacy Creator query routes, the Creator plan route and three
Journey business routes remained mounted independently and returned
mock data or a falsely queued plan without a test-only runtime gate.

All seven business handlers now authenticate and require their existing
permission before returning a 503 outside NODE_ENV=test. Neither data,
AI chat, template nor job execution is available without actual
verification. The public Journey liveness endpoint remains unchanged.

Authorized disposable fixture responses retain existing query payload
shapes and include explicit mockOnly/networkRequestPerformed metadata.
The plan now returns TEMPLATE_PREVIEW and jobDispatched=false (never
QUEUED); chat explicitly says modelExecuted=false. Prompts and messages
are validated and bounded to 4000 trimmed characters. Journey analytics
rejects invalid ranges, conflicting aliases and malformed channels;
unknown/no-match combinations return 404. Snapshot copies prevent
mutation of the shared immutable synthetic fixture.

The Analytics service uses the existing standalone PlatformError
class, identical to the re-export from the HTTP error module; this
allows native dependency-free handler tests without importing Zod.

Four native Node 24 tests passed against all eight registered handler
functions (seven business, one liveness), actual in-process services
and authenticated-principal fixtures:

```sh
node --experimental-transform-types --import ./backend/scripts/typescript-local-resolver.mjs --test backend/scripts/creator-journey-boundary.test.mjs
```

No live YouTube/AI calls, generated content, queue dispatch or financial
operations. Not a Fastify HTTP/JWT integration or full build test;
previous dependency-integrity blocker remains. Targeted partial
evidence stays 22/23, gap #2 actual Core binding remains unverified.
