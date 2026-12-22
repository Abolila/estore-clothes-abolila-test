#!/usr/bin/env bash
# Bring a fresh checkout to a runnable local state.
# Installs dependencies, checks/creates local env, applies the Prisma schema,
# and seeds only when the catalog is empty. Never prints secret values.
#
# Usage:
#   bash scripts/init-project.sh
#   pnpm init:store

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
# shellcheck source=scripts/lib-local.sh
source "$ROOT/scripts/lib-local.sh"

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || abolila_die "missing required command: $1"
}

need_cmd node
need_cmd pnpm
need_cmd openssl
need_cmd python3

node_major="$(node -p "process.versions.node.split('.')[0]")"
if [[ "$node_major" -lt 20 ]]; then
  abolila_die "Node.js 20+ is required (found $(node -v))"
fi

abolila_log "init: checking environment files"

if [[ ! -f .env.example ]]; then
  abolila_die ".env.example is missing"
fi
if [[ ! -f .env ]]; then
  cp .env.example .env
  abolila_log "init: created .env from .env.example"
fi
if [[ ! -f .env.local ]]; then
  cp .env.example .env.local
  abolila_log "init: created .env.local from .env.example"
fi

# Database password for local Docker Compose / local Postgres.
pg_pass="$(abolila_env_value .env POSTGRES_PASSWORD)"
if [[ -z "$pg_pass" ]]; then
  pg_pass="$(abolila_random_secret 32)"
  abolila_set_env_key .env POSTGRES_PASSWORD "$pg_pass"
  abolila_set_env_key .env.local POSTGRES_PASSWORD "$pg_pass"
  abolila_log "init: generated POSTGRES_PASSWORD in .env (value not shown)"
fi

pg_user="$(abolila_env_value .env POSTGRES_USER)"
pg_user="${pg_user:-postgres}"
pg_db="$(abolila_env_value .env POSTGRES_DB)"
pg_db="${pg_db:-abolila_store}"

db_url="$(abolila_env_value .env DATABASE_URL)"
if [[ -z "$db_url" ]]; then
  db_url="postgresql://${pg_user}:${pg_pass}@127.0.0.1:5432/${pg_db}"
  abolila_set_env_key .env DATABASE_URL "$db_url"
  abolila_set_env_key .env.local DATABASE_URL "$db_url"
  abolila_log "init: set DATABASE_URL in .env (value not shown)"
fi

jwt="$(abolila_env_value .env JWT_SECRET)"
if [[ -z "$jwt" ]]; then
  jwt="$(abolila_random_secret 48)"
  abolila_set_env_key .env JWT_SECRET "$jwt"
  abolila_set_env_key .env.local JWT_SECRET "$jwt"
  abolila_log "init: generated JWT_SECRET in .env (value not shown)"
fi

# Keep .env.local in sync for keys Next.js reads, without overwriting a user value.
sync_local_from_env() {
  local key="$1"
  local env_val local_val
  env_val="$(abolila_env_value .env "$key")"
  local_val="$(abolila_env_value .env.local "$key")"
  if [[ -n "$env_val" && -z "$local_val" ]]; then
    abolila_set_env_key .env.local "$key" "$env_val"
  fi
}
sync_local_from_env DATABASE_URL
sync_local_from_env POSTGRES_PASSWORD
sync_local_from_env POSTGRES_USER
sync_local_from_env POSTGRES_DB
sync_local_from_env JWT_SECRET

admin_pw="$(abolila_env_value .env SEED_ADMIN_PASSWORD)"
if [[ -n "$admin_pw" && ${#admin_pw} -lt 12 ]]; then
  abolila_die "SEED_ADMIN_PASSWORD is set but shorter than 12 characters. Choose a longer password in .env. The value is not printed."
fi
if [[ "$admin_pw" == "admin" || "$admin_pw" == "admin/admin" ]]; then
  abolila_die "SEED_ADMIN_PASSWORD must not be a default such as admin. Set a private password in .env."
fi
if [[ -z "$admin_pw" ]]; then
  admin_pw="$(abolila_random_secret 24)"
  abolila_set_env_key .env SEED_ADMIN_PASSWORD "$admin_pw"
  abolila_set_env_key .env.local SEED_ADMIN_PASSWORD "$admin_pw"
  abolila_log "init: generated SEED_ADMIN_PASSWORD in .env (value not shown). Open .env to sign in, or set your own password there and re-run init before the first seed."
else
  sync_local_from_env SEED_ADMIN_PASSWORD
fi

staff_pw="$(abolila_env_value .env SEED_STAFF_PASSWORD)"
if [[ -z "$staff_pw" ]]; then
  staff_pw="$(abolila_env_value .env SEED_ADMIN_PASSWORD)"
  abolila_set_env_key .env SEED_STAFF_PASSWORD "$staff_pw"
  abolila_set_env_key .env.local SEED_STAFF_PASSWORD "$staff_pw"
fi

abolila_chmod_private .env .env.local
abolila_load_env "$ROOT"

if [[ -z "${DATABASE_URL:-}" ]]; then
  abolila_die "DATABASE_URL must be set in .env"
fi
if [[ -z "${SEED_ADMIN_PASSWORD:-}" || ${#SEED_ADMIN_PASSWORD} -lt 12 ]]; then
  abolila_die "SEED_ADMIN_PASSWORD must be at least 12 characters in .env"
fi

abolila_log "init: installing dependencies"
if command -v corepack >/dev/null 2>&1; then
  corepack enable >/dev/null 2>&1 || true
fi
pnpm install

ensure_postgres() {
  if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    abolila_log "init: starting PostgreSQL with Docker Compose"
    docker compose up -d --wait db
    return 0
  fi

  if command -v pg_isready >/dev/null 2>&1 && pg_isready -h 127.0.0.1 -p 5432 >/dev/null 2>&1; then
    abolila_log "init: using PostgreSQL already listening on 127.0.0.1:5432"
    return 0
  fi

  if command -v pg_isready >/dev/null 2>&1; then
    if command -v pg_ctlcluster >/dev/null 2>&1; then
      abolila_log "init: starting the local PostgreSQL cluster"
      sudo pg_ctlcluster 16 main start >/dev/null 2>&1 || sudo pg_ctlcluster 15 main start >/dev/null 2>&1 || true
    elif command -v service >/dev/null 2>&1; then
      sudo service postgresql start >/dev/null 2>&1 || true
    fi
    if pg_isready -h 127.0.0.1 -p 5432 >/dev/null 2>&1 || pg_isready >/dev/null 2>&1; then
      abolila_log "init: local PostgreSQL is running"
      return 0
    fi
  fi

  abolila_die "PostgreSQL is not running. Start it with: docker compose up -d db   (or install/start local Postgres on port 5432)"
}

ensure_postgres

# If we started a brand-new local cluster, make sure the configured role/db exist.
# Failures here are non-fatal when Docker already created the database from compose env.
ensure_local_role_and_db() {
  command -v psql >/dev/null 2>&1 || return 0
  local user db pass
  user="${POSTGRES_USER:-postgres}"
  db="${POSTGRES_DB:-abolila_store}"
  pass="${POSTGRES_PASSWORD:-}"
  [[ -n "$pass" ]] || return 0

  # Peer/sudo path for a machine-local cluster. Do not print the password.
  if ! [[ "$user" =~ ^[A-Za-z_][A-Za-z0-9_]*$ && "$db" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
    abolila_warn "POSTGRES_USER / POSTGRES_DB must be simple identifiers for local role setup"
    return 0
  fi
  if sudo -n -u postgres psql -d postgres -c 'SELECT 1' >/dev/null 2>&1; then
    local escaped_pass="${pass//\'/\'\'}"
    sudo -u postgres psql -d postgres -v ON_ERROR_STOP=1 <<SQL >/dev/null
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${user}') THEN
    CREATE ROLE ${user} LOGIN PASSWORD '${escaped_pass}';
  ELSE
    ALTER ROLE ${user} WITH LOGIN PASSWORD '${escaped_pass}';
  END IF;
END
\$\$;
SQL
    if ! sudo -u postgres psql -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='${db}'" | grep -q 1; then
      sudo -u postgres createdb -O "$user" "$db"
    fi
    sudo -u postgres psql -d postgres -c "GRANT ALL PRIVILEGES ON DATABASE ${db} TO ${user};" >/dev/null
    abolila_log "init: ensured local database and role exist"
  fi
}

ensure_local_role_and_db

abolila_log "init: prisma generate"
pnpm exec prisma generate

if compgen -G "prisma/migrations/*/migration.sql" >/dev/null; then
  abolila_log "init: prisma migrate deploy"
  pnpm exec prisma migrate deploy
else
  abolila_log "init: no Prisma migrations in this repo; applying schema with prisma db push (no data-loss flag)"
  pnpm exec prisma db push --skip-generate
fi

product_count() {
  node --input-type=module -e '
    import { PrismaClient } from "@prisma/client";
    const prisma = new PrismaClient();
    try {
      const n = await prisma.product.count();
      process.stdout.write(String(n));
    } catch {
      process.stdout.write("0");
    } finally {
      await prisma.$disconnect();
    }
  '
}

count="$(product_count || echo 0)"
if [[ "$count" == "0" ]]; then
  abolila_log "init: catalog is empty — running the project seed (password is not printed)"
  pnpm exec prisma db seed
  if [[ -f scripts/generate-demo-images.ts ]]; then
    pnpm images:demo || abolila_warn "demo image generation skipped"
  fi
  ALLOW_DEMO_SEED=true pnpm db:seed:demo || abolila_warn "demo overlay seed skipped"
else
  abolila_log "init: catalog already has ${count} product(s) — skipping destructive prisma db seed so orders and shop data stay"
fi

abolila_log "init: complete"
abolila_log "init: next step — pnpm dev    (cleans stale Next.js output, then starts the store)"
abolila_log "init: store http://localhost:3000/ar    admin http://localhost:3000/ar/admin"
abolila_log "init: admin password is SEED_ADMIN_PASSWORD in .env (not printed here)"
