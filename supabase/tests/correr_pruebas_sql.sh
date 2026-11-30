#!/usr/bin/env bash
# Corre la migración y las pruebas de seguridad en un Postgres local desechable (requiere initdb/pg_ctl y usuario postgres).
set -euo pipefail
R="$(cd "$(dirname "$0")/../.." && pwd)"; D=$(mktemp -d /tmp/pgtest.XXXX); chown postgres "$D"
PB=/usr/lib/postgresql/16/bin
su postgres -c "$PB/initdb -D $D/data -A trust >/dev/null && $PB/pg_ctl -D $D/data -o '-p 54399 -k $D' -l $D/log start >/dev/null"
sleep 2; trap 'su postgres -c "$PB/pg_ctl -D $D/data stop >/dev/null"' EXIT
P="psql -h $D -p 54399 -U postgres -d postgres -q"
su postgres -c "$P -v ON_ERROR_STOP=1 -f $R/supabase/tests/stubs.sql && $P -v ON_ERROR_STOP=1 -f $R/supabase/migrations/20261118000000_catalogo.sql && $P -f $R/supabase/tests/seguridad.sql"
