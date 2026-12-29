# API cache and session isolation checkpoint — 2026-12-29

The prior dormant automatic response-cache implementation could serve cached admin/owner data in its onRequest hook before authentication and handler authorization. It also used shared keys for some sensitive routes and an anonymous fallback. The API actually mounted a separate header-only cache middleware, which could still leave a browser holding private responses across identity changes.

- Explicit `Cache-Control: no-store` on API responses, including protected failures and auth responses. Frontend static assets remain outside this policy.
- Legacy automatic API response-cache registration remains a compatibility adapter to the no-store policy. It performs no cache lookup or write, rejects custom automatic cache registrations, and cannot short-circuit authorization.
- Regression cases cover an unauthorized request after a successful authorized one, a deliberately seeded legacy admin response with the adapter registered before authentication, and rejection of custom automatic caches.
- Explicit data-level cache helpers and warming utilities are separate; their owner, permission, freshness, invalidation and storage boundaries still require review before protected data use. This is not a claim of complete cache production certification or load capacity.

Local Node 24 TypeScript verification, four targeted suites / 34 tests, and backend build passed. No deployment, external connection, real payment or main branch change.
