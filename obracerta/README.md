# ObraCerta

Renovation planning platform for Australian homeowners: from "I want to
renovate" to a trade-ready Scope of Works, an honest cost range, and exclusive
briefs to verified local trades. The product name is a working title - see
`src/config/brand.ts`.

- `HANDOVER.md` - architecture, setup, tests, launch paths
- `DECISIONS.md` - design decisions and rationale
- `PROGRESS.md` - status per delivery gate
- `LAUNCH_BLOCKERS.md` - human actions required before launch

Quick start:

```
npm install
npm run dev
```

The planner works with no environment configuration at all; see
`.env.example` for the optional integrations (Supabase, Anthropic, Stripe,
Resend).

Principles baked in: no pay-per-lead mechanics, estimates are always ranges
from versioned benchmark tables (never LLM-generated figures), reviews cannot
be bought or buried, RLS on every table from the first migration, and the app
functions with the LLM down.
