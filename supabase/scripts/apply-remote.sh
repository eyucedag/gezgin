#!/usr/bin/env bash
# Applies pending migrations to a hosted Supabase project via the Management API.
# Each migration runs in its own transaction and is recorded in supabase_migrations.schema_migrations
# (same table the Supabase CLI uses). Already-applied versions are skipped. Never edits applied files.
#
# Usage: SUPABASE_PROJECT_REF=<ref> SUPABASE_ACCESS_TOKEN=<token> bash supabase/scripts/apply-remote.sh [--dry-run]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REF="${SUPABASE_PROJECT_REF:?set SUPABASE_PROJECT_REF}"
TOKEN="${SUPABASE_ACCESS_TOKEN:?set SUPABASE_ACCESS_TOKEN}"
DRY_RUN="${1:-}"

query() { # $1 = SQL; prints JSON result, fails on HTTP error
  local body out code
  body="$(python3 -c 'import json,sys; print(json.dumps({"query": sys.stdin.read()}))' <<<"$1")"
  # The body goes through stdin: large migrations (boundary data) exceed the argument size limit.
  out="$(printf '%s' "$body" | curl -sS -m 300 -X POST "https://api.supabase.com/v1/projects/$REF/database/query" \
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
    --data-binary @- -w $'\n%{http_code}')"
  code="${out##*$'\n'}"; out="${out%$'\n'*}"
  if [[ "$code" != 2* ]]; then echo "HTTP $code: $out" >&2; return 1; fi
  printf '%s' "$out"
}

query "create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);" >/dev/null

applied="$(query "select coalesce(json_agg(version), '[]') as v from supabase_migrations.schema_migrations;" \
  | python3 -c 'import json,sys; r=json.load(sys.stdin); print(" ".join(json.loads(json.dumps(r[0]["v"])) if r else []))')"

for f in "$ROOT"/migrations/*.sql; do
  name="$(basename "$f" .sql)"; version="${name%%_*}"; label="${name#*_}"
  if [[ " $applied " == *" $version "* ]]; then echo "skip    $name (already applied)"; continue; fi
  if [[ "$DRY_RUN" == "--dry-run" ]]; then echo "pending $name"; continue; fi
  sql="$(cat "$f")"
  esc_label="${label//\'/\'\'}"
  query "begin;
$sql
insert into supabase_migrations.schema_migrations (version, name, statements) values ('$version', '$esc_label', array[]::text[]);
commit;" >/dev/null
  echo "applied $name"
done
