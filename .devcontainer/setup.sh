#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env.local ]]; then
  cp .env.example .env.local
fi

# Prisma CLI reads .env (not .env.local). Passwords come from env / .env — never hardcode.
if [[ ! -f .env ]]; then
  cp .env.example .env
fi

ensure_local_db_env() {
  local pass user db
  set -a
  # shellcheck source=/dev/null
  source .env
  set +a
  user="${POSTGRES_USER:-postgres}"
  db="${POSTGRES_DB:-abolila_store}"
  pass="${POSTGRES_PASSWORD:-}"
  if [[ -z "$pass" ]]; then
    pass="$(openssl rand -base64 24 | tr -d '/+=' | head -c 32)"
    if grep -q '^POSTGRES_PASSWORD=' .env; then
      sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=${pass}|" .env
    else
      printf '\nPOSTGRES_PASSWORD=%s\n' "$pass" >> .env
    fi
  fi
  if [[ -z "${DATABASE_URL:-}" ]]; then
    local url="postgresql://${user}:${pass}@127.0.0.1:5432/${db}"
    if grep -q '^DATABASE_URL=' .env; then
      sed -i "s|^DATABASE_URL=.*|DATABASE_URL=${url}|" .env
    else
      printf '\nDATABASE_URL=%s\n' "$url" >> .env
    fi
  fi
  set -a
  # shellcheck source=/dev/null
  source .env
  set +a
}

ensure_local_db_env
if [[ -z "${DATABASE_URL:-}" || -z "${POSTGRES_PASSWORD:-}" ]]; then
  echo "ERROR: DATABASE_URL and POSTGRES_PASSWORD must be set in .env for local Postgres." >&2
  exit 1
fi

corepack enable
pnpm install

# PostgreSQL from the repo's docker-compose.yml (Docker-outside-of-docker in Codespaces).
docker compose up -d --wait db

pnpm exec prisma generate
pnpm exec prisma db push
pnpm exec prisma db seed
pnpm images:demo
ALLOW_DEMO_SEED=true pnpm db:seed:demo

# Local free image-ai weights (u2net + Real-ESRGAN) — setup-time only; inference stays offline
pnpm image-ai:models -- --all || echo "WARN: image-ai model download skipped (network?); run pnpm image-ai:models -- --all later"
pnpm visual-search:seed || echo "WARN: visual search embeddings skipped"

echo "Setup complete. Run: pnpm dev"
echo "Optional image AI: cd apps/image-ai && pip install -r requirements.txt && IMAGE_AI_API_KEY=<your-key> python main.py"
echo "  or: docker compose up -d --build image-ai"