# LAUNCH BLOCKERS

Items requiring human action or review before any public launch. None of these
block local development or the G2 free-planner deployment path.

1. **Supabase project (ap-southeast-2).** Create the dedicated project, apply `supabase/migrations/` via the Supabase CLI, set `NEXT_PUBLIC_SUPABASE_URL` / keys. Auth providers to enable: email, passkeys, Google OAuth. Until then the app runs in DB-less planner mode by design.
2. **Anthropic API key.** Set `ANTHROPIC_API_KEY` (+ model id via `MAL_MODEL_SCOPE`) to enable LLM-worded scopes; the deterministic fallback serves scopes without it.
3. **Benchmark data replacement.** All seeded rates are indicative public benchmarks (`source_notes: "indicative public benchmarks, replace before launch"`). Licence current HIA/quantity-surveyor data and load it as a new benchmark version before launch.
4. **Legal review (solicitor).** Privacy policy, collection notice and terms are structured DRAFTS with TODO markers (`/legal/*`). The per-state licensing thresholds and register links in `src/config/compliance/licensing.ts` and the approvals notes must be verified by a human before launch.
5. **Brand/trademark.** "ObraCerta" is a working title. Clear the trademark, then rebrand via `src/config/brand.ts` (one file).
6. **Stripe live configuration.** Create live products/prices for pro and featured tiers, set `STRIPE_PRICE_*`, live keys and webhook secret; decide real pricing (placeholders: $49/$129). Build the checkout route (webhook handler is in place).
7. **Resend domain.** Verify a sending domain and set `EMAIL_FROM`; transactional templates to be added alongside brief notifications.
8. **Repository extraction.** The platform currently lives in `obracerta/` inside the minesweeper repository (see DECISIONS 1). Extract to a dedicated private `obracerta` repo (git subtree split preserves history) before external collaborators join.
9. **Remove example listings.** In-code example listings render only when the live directory is empty and are always labelled; confirm removal/flag-off at launch, and exclude any `is_example` DB rows.
10. **Load and concurrency soak tests.** Multi-connection race tests for brief sending and free-tier metering against a staging Supabase (the invariants are DB-enforced and covered by the sequential policy suite; soak coverage is still owed).
11. **Dependency audit + secret scan in CI.** Root repo runs gitleaks; add `npm audit` gating and a scheduled dependency review for `obracerta/` when the repo is extracted.
12. **Accessibility pass.** Palette pairings were chosen for AA (amber-on-navy used at large sizes only) but a full WCAG 2.1 AA audit with assistive tech is owed before launch.
13. **Anonymous rate limiting behind a load balancer.** The in-memory 5/hour guard on `/api/scope` is per-instance; move to a shared store (or push anonymous generation behind auth) when deploying to more than one instance.
