#!/usr/bin/env bash
# Deploys one Edge Function (index.ts plus sibling .ts modules, tests excluded) via the Management API. JWT checking is done inside
# the function (it calls /auth/v1/user), so verify_jwt is off at the gateway.
# Usage: SUPABASE_PROJECT_REF=<ref> SUPABASE_ACCESS_TOKEN=<token> bash supabase/scripts/deploy-function.sh <slug>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REF="${SUPABASE_PROJECT_REF:?set SUPABASE_PROJECT_REF}"
TOKEN="${SUPABASE_ACCESS_TOKEN:?set SUPABASE_ACCESS_TOKEN}"
SLUG="${1:?function slug}"
FILE="$ROOT/functions/$SLUG/index.ts"
[[ -f "$FILE" ]] || { echo "missing $FILE" >&2; exit 1; }
files=()
for f in "$ROOT/functions/$SLUG"/*.ts; do
  name="$(basename "$f")"
  [[ "$name" == *.test.* ]] && continue
  files+=(-F "file=@$f;filename=$name;type=application/typescript")
done
curl -sS -m 120 -X POST "https://api.supabase.com/v1/projects/$REF/functions/deploy?slug=$SLUG" \
  -H "Authorization: Bearer $TOKEN" \
  --form-string "metadata={\"entrypoint_path\":\"index.ts\",\"name\":\"$SLUG\",\"verify_jwt\":false}" \
  "${files[@]}" -w $'\nHTTP %{http_code}\n'
