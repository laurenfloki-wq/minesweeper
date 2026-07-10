# PROGRESS

Status against the delivery gates (Section 14). Updated 2026-07-10.

## G0 - Foundation: COMPLETE
- Next.js 15 (App Router) + TypeScript strict scaffold in `obracerta/`.
- Brand constant module (`src/config/brand.ts`), Tailwind v4 design tokens, three brand fonts via next/font, blueprint grid backdrop, dimension-line stage nav.
- `.env.example` documented; CSP and security headers in `next.config.ts`.
- CI: `.github/workflows/obracerta-ci.yml` (typecheck, lint, unit tests with coverage gate, RLS policy suite on a shadow Postgres service, Playwright e2e).
- MAL skeleton with retries, timeout, schema validation, hard-ban sanitiser, and deterministic fallback.

## G1 - Identity: COMPLETE (schema + validation layer)
- Migrations: profiles (role enum, region, onboarded), trade_businesses (ABN checksum enforced in the DB, licence status enum designed for later automated verification, controlled category vocabulary), supplier_listings.
- ABN checksum + per-state licence format validation in TS (unit tested) and SQL.
- RLS on every table; policy tests green, including role-escalation and self-verification guards.
- Interactive sign-in flows intentionally activate once a Supabase project is configured (see DECISIONS 21, LAUNCH_BLOCKERS 1).

## G2 - Planner core: COMPLETE (the shippable free tool)
- 12 data-driven wizard configs with shared zod validation (client and server identical).
- Multi-rectangle measurement tool, metric only, named sections, mobile-first.
- ScopeSchema; scope generation through the MAL with deterministic template fallback; homeowner edits bump the scope version.
- Deterministic checklist derivation with persisted done-states.
- Branded server-side PDF export with verbatim disclaimer and product-URL footer.
- E2E: full homeowner happy path passes headless.

## G3 - Estimation: COMPLETE
- Pure engine `(input, benchmarks) -> range + line items`, 100% branch coverage enforced in CI.
- Benchmark tables migration + seed generated from the TS source (HIA-anchored indicative figures, flagged for replacement).
- Region and finish multipliers, 12.5% contingency line flagged recommended, "Why this number" line-item panel, verbatim disclaimer on every estimate surface, per-state licensing and approvals panels.

## G4 - Marketplace: COMPLETE (data layer + directory), UI thin by design
- Directory with category filters, licence badges, price bands, labelled Featured placement and labelled example listings.
- Briefs schema + atomic functions: send_brief (max 3, rate limited, atomic), respond_to_brief (quote range/decline), accept_quote (audited contact reveal), withdraw, viewed.
- Contact reveal gated in the database and covered by policy tests.
- Brief send/compare UI activates with the Supabase project (LAUNCH_BLOCKERS 1).

## G5 - Monetisation and reviews: COMPLETE (data layer + webhook)
- Subscription tiers config (flat fees only), free-tier response metering (atomic, tested).
- Stripe webhook route (signature-verified) applying tier changes via the audited, revoked-by-default set_subscription_tier function.
- Reviews: engagement-gated creation, negative reviews publish, right-of-reply, moderation only via logged admin function - all covered by policy tests.

## G6 - Materials: COMPLETE (v1-light)
- Shopping list derived from project type + measurements with wastage math; no pricing claims.
- Supplier directory with category match links from shopping list items.

## G7 - Hardening: SUBSTANTIALLY COMPLETE
- Green: typecheck, lint, 40 unit tests, engine coverage gate, full RLS/atomicity policy suite, 2 e2e specs, prompt-injection and PostgREST-injection defences exercised in tests.
- Deferred to launch (tracked in LAUNCH_BLOCKERS.md): multi-connection load test of brief flows, dependency audit automation, full manual accessibility pass, storage upload validation (no upload surface exists yet).
