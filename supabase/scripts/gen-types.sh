#!/usr/bin/env bash
# Regenerates apps/mobile/src/lib/database.types.ts from the hosted project (Management API).
# Usage: SUPABASE_PROJECT_REF=<ref> SUPABASE_ACCESS_TOKEN=<token> bash supabase/scripts/gen-types.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/apps/mobile/src/lib/database.types.ts"
REF="${SUPABASE_PROJECT_REF:?set SUPABASE_PROJECT_REF}"
TOKEN="${SUPABASE_ACCESS_TOKEN:?set SUPABASE_ACCESS_TOKEN}"
json="$(curl -sSf -m 60 "https://api.supabase.com/v1/projects/$REF/types/typescript?included_schemas=public" \
  -H "Authorization: Bearer $TOKEN")"
{
  echo "// GENERATED from the Supabase project — do not edit by hand."
  echo "// Regenerate: bash supabase/scripts/gen-types.sh"
  python3 -c 'import json,sys; print(json.load(sys.stdin)["types"])' <<<"$json"
  echo
  echo "export type ProfileRow = Database['public']['Tables']['profiles']['Row'];"
} > "$OUT"
echo "wrote $OUT"
