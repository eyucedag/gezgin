#!/usr/bin/env bash
# Runs migrations + pgTAP tests on a throwaway local PostgreSQL 16 cluster (no Docker needed).
# Requires: postgresql-16, postgresql-16-postgis-3, postgresql-16-pgtap. Uses the shim in tests/local/.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
WORK="$(mktemp -d)"
PORT="${PGPORT_TEST:-54329}"
RUN=()
if [ "$(id -u)" = "0" ]; then chown postgres "$WORK"; RUN=(runuser -u postgres --); fi
cleanup() { "${RUN[@]}" "$PGBIN/pg_ctl" -D "$WORK/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$WORK"; }
trap cleanup EXIT

"${RUN[@]}" "$PGBIN/initdb" -D "$WORK/data" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null
"${RUN[@]}" "$PGBIN/pg_ctl" -D "$WORK/data" -o "-p $PORT -k $WORK -c listen_addresses=''" -w start >/dev/null
PSQL=(psql -h "$WORK" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -X)

"${PSQL[@]}" -c 'create database gezgin_test' postgres
"${PSQL[@]}" -f "$ROOT/tests/local/supabase_shim.sql" gezgin_test
for f in "$ROOT"/migrations/*.sql; do
  echo "migration: $(basename "$f")"
  "${PSQL[@]}" -f "$f" gezgin_test
done

status=0
for t in "$ROOT"/tests/database/*.test.sql; do
  echo "test: $(basename "$t")"
  out="$(cd "$(dirname "$t")" && "${PSQL[@]}" -t -A -f "$t" gezgin_test 2>&1)" || status=1
  echo "$out" | grep -E '^(ok|not ok|#)|ERROR|psql:' || true
  echo "$out" | grep -qE '^not ok|Looks like|ERROR' && status=1
done
exit $status
