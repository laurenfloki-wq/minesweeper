#!/usr/bin/env bash
# Runs the SQL policy suite against a shadow Postgres (Section 13.1-13.2).
# Usage: DATABASE_URL=postgres://... npm run test:policies
set -euo pipefail

cd "$(dirname "$0")/../.."

DB="${DATABASE_URL:-postgres://postgres:postgres@localhost:5432/obracerta_shadow}"

echo "== shadow shim =="
psql "$DB" -v ON_ERROR_STOP=1 -q -f supabase/shadow/00_auth_shim.sql

echo "== migrations =="
for f in supabase/migrations/*.sql; do
  echo "   $f"
  psql "$DB" -v ON_ERROR_STOP=1 -q -f "$f"
done

echo "== grants =="
psql "$DB" -v ON_ERROR_STOP=1 -q -f supabase/shadow/99_grants.sql

echo "== policy tests =="
psql "$DB" -v ON_ERROR_STOP=1 -q -f supabase/tests/policy_tests.sql

echo "ALL POLICY TESTS PASSED"
