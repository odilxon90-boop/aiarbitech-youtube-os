# Creator AI public-site reconstruction (proposed change)

Source reference: publicly accessible pages at https://arbitechglobal.com/ (inspected 2026-12-29).
Baseline: YouTube OS main commit `6aea604a256a32f7137af5fcf22fa6342b414d22`.

## Scope and architecture
- Public-facing interface recreated in React/TypeScript/Vite using the existing frontend, scoped styles, and no new dependency.
- Keep the established /youtube-os/ and /youtube-os/creator workspace paths and existing page components. Public reconstruction is exposed at / (root deployment) and /youtube-os/welcome on existing base-path deployments. Login, registration and password recovery are visual development shells only; fields deliberately disabled and no credentials are accepted.
- Six feature cards map to existing workspace routes (creator, assistant, goals, prompts, music, workflow, governance, analytics, wallet, settings). Existing backend, data ownership, roles and authorization, contracts and deployment architecture are not changed.
- Public interface language selectors provide English, Uzbek and Russian with English fallback for untranslated descriptive content. Original 30-language target is explicitly a roadmap, not claimed as implemented.
- Original 70/30 revenue concept is reference text only; no commission, payment or binding terms are implemented.
- The original website-development offer is preserved as non-operational reference UI, because general web-service commerce is outside the YouTube OS domain.
- No user authentication, Google OAuth, YouTube publishing, AI-provider capability, Payoneer or billing is configured by this proposed change. Do not use this as a production access page.
- Private hosted preview is built with `vite build --mode clone-preview --base=/`; deployment CSP disables outbound connections. Original workspace components may display their existing fallback/demo visuals or request failures; they do not show live account data.
- Source inspection did not include authenticated pages. Public visual reconstruction approximates assets, font (Georgia instead of Sentient), decorative effects, icons and animations. It does not claim pixel-perfect or backend parity.

## Review and release
- PROPOSED: visual frontend addition only. No architecture-freeze exception or Global API approval is implied.
- Governance/security review required before merging; do not merge or deploy the production repository automatically.
- Validate with `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` in frontend.
- For root-domain production deployment, select a reviewed root-base build (`vite build --base=/`) and configure SPA rewrites; for existing platform deployment use existing Vite base. Connect authorized Identity only after approved contracts and secure server-side configuration are available.
