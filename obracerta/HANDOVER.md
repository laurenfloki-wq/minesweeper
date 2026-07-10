# HANDOVER

ObraCerta (working title) - B2C renovation planning platform.
Built 2026-07-10 against the v1.0 commissioning brief. Read alongside
`DECISIONS.md`, `PROGRESS.md` and `LAUNCH_BLOCKERS.md`.

## Architecture summary

Next.js 15 App Router, TypeScript strict, Tailwind v4. Three layers:

1. **Pure domain logic** (`src/lib/`) - no I/O, fully unit-tested:
   - `scope/`: `ScopeSchema` (zod contract for every scope that reaches the UI), typed trade-sequencing templates for all 12 project types, deterministic scope assembly, checklist derivation.
   - `estimator/`: pure `(input, benchmarks) -> Estimate` engine, integer cents, 100% branch coverage enforced; in-repo benchmark seed mirrors the SQL seed via `scripts/generate-benchmark-seed.mjs`.
   - `mal/`: the only module touching the Anthropic SDK. Model ids from env; retries, timeout, output schema validation, hard-ban sanitiser (currency/guarantees/licence claims stripped and logged), prompt-injection delimiting, deterministic fallback. The app is fully functional with no API key.
   - `abn.ts` / `licence.ts`: ATO checksum, per-state licence format validation.
   - `materials/`: shopping-list derivation with wastage math.
2. **Database** (`supabase/migrations/`, 8 files) - every table created with RLS in the same migration; all multi-step writes are security-definer Postgres functions (send_brief, respond_to_brief, accept_quote, create_review, reply_to_review, moderate_review, consume_rate_limit, consume_brief_response, set_subscription_tier). Contact reveal, max-3 recipients, review engagement gating, quota metering and rate limits are all DB-enforced and covered by `supabase/tests/policy_tests.sql`.
3. **App** (`src/app/`) - landing, planner (`/plan`, client-side, works with zero backend), trades and suppliers directories (live data when Supabase is configured, labelled examples otherwise), business onboarding checker, legal drafts, API routes for scope generation (rate-limited, server-validated) and PDF export, Stripe webhook.

Config that product/legal will touch lives in `src/config/`: brand (one-file rebrand), trade categories and project-type mappings, wizard question sets (data, not JSX), compliance text (disclaimer verbatim, per-state licensing, approvals), subscription tiers.

## Environment setup

```
cd obracerta
npm install
cp .env.example .env.local   # fill what you have; everything is optional for the planner
npm run dev
```

With no env vars at all you get the complete G2 planner (wizard, measuring
tool, scope via deterministic templates, estimate from in-repo benchmarks,
checklist, PDF, materials list) plus directories with labelled examples.
Add `ANTHROPIC_API_KEY` for LLM-worded scopes; add Supabase vars for live
directories and (as flows are activated) accounts, briefs and reviews; add
Stripe vars for subscriptions.

## Running tests

```
npm run typecheck        # strict TS
npm run lint             # eslint (next core-web-vitals + typescript)
npm run test             # 40 vitest unit tests
npm run test:coverage    # + enforces 100% branch coverage on the estimator engine
npm run test:policies    # RLS/atomicity suite; needs DATABASE_URL to a throwaway Postgres
npm run test:e2e         # Playwright; set PLAYWRIGHT_CHROMIUM_PATH to reuse a system browser
node --experimental-strip-types scripts/generate-benchmark-seed.mjs  # regen SQL seed after editing seed.ts
```

CI (`.github/workflows/obracerta-ci.yml`) runs all of the above on every PR
touching `obracerta/`, with the policy suite against a postgres:16 service.

## Known limitations

- No live Supabase project exists yet, so auth, brief sending, quote comparison, reviews UI and the benchmark-upload admin UI are schema/function-complete but not wired to screens. This ordering was deliberate: the database contracts are the hard part and are tested; screens over tested RPCs are mechanical.
- Anonymous scope-generation rate limiting is per-instance in memory (see LAUNCH_BLOCKERS 13).
- Benchmark figures are indicative placeholders; estimates are honest in structure but not yet in calibration.
- Notifications/email templates are stubbed at the schema level only.
- Concurrency soak tests and full accessibility audit are owed at launch hardening (G7 deferred items).

## Launch path recommendation

**Recommended: G2-only launch (planner as free tool).** It is deployable today
from this branch with zero backend services: a static-ish Next deployment
serving the wizard -> scope -> estimate -> PDF loop. The PDF footer is the
growth loop; the trades directory renders labelled examples that convert to
live listings the moment the Supabase project is configured. Risk surface is
minimal (no accounts, no PII beyond nothing, no payments) and the estimate
disclaimer + compliance panels are already in place. Ship it, measure scope
generations and PDF exports, and collect trade waitlist interest via the
"List your business" page.

**Full-platform launch** requires LAUNCH_BLOCKERS 1-9 (Supabase project,
benchmark licensing, legal review, trademark, Stripe live, extraction to a
dedicated repo) plus wiring the brief/review screens to the existing tested
RPCs - the remaining work is UI plumbing, not architecture.
