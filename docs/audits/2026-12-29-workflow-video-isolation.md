# Workflow and Video Studio — owner-isolation fixes

Scope: independent YouTube OS private code review after security
conformance. No model, media rendering, scheduling, Google upload,
provider, settlement or actual video/music execution is activated.

- Workflow IDs are unique and state/history are isolated per app
  instance and verified owner. Start derives its owner from the
  authentication middleware; a supplied conflicting owner is denied.
  Reads/history/transition operations enforce ownership before access.
  Foreign or missing workflows return 404 without exposing existence.
  Start and valid transitions are reflected in history; terminal
  transitions remain invalid. Mock fixtures remain test-only, and
  returned workflow declares MOCK_ONLY. No actual job is dispatched.
- Video scripts and sample projects are owner-isolated. A generated
  structured template is read back by the same owner and inaccessible
  to other creators; the preview store is bounded, in-memory, and
  intended only for the present mock component. The result is marked
  TEMPLATE_PREVIEW; no AI generation or real video creation is claimed.
  Test fixture scripts/projects are only assigned to the synthetic
  test creator. Invalid/non-string input is rejected rather than
  producing an internal exception.
- Removed unused alternate video fixture arrays from the route module
  (only the existing controller is authoritative). The seed labels,
  routes and intended mock functionality otherwise remain compatible.
- Real durable owner repositories, real workflow/job execution,
  media rights tracking, local GPU rendering and approved cross-platform
  integration remain separate future acceptance gates.

## Verification
Backend typecheck, targeted 4 suites / 22 tests (Workflow, Video,
content UAT and authentication) and backend build passed on Node 24.
New regression cases cover owner isolation, dynamic history, unique
preview readback, malformed input and app-instance separation.
The prior full backend/frontend conformance evidence is retained in
the previous checkpoint; no full production or real media test claim.
