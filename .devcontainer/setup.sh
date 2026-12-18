#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env.local ]]; then
  cp .env.example .env.local
fi

# Prisma CLI reads .env (not .env.local). Codespaces also sets DATABASE_URL in remoteEnv.
if [[ ! -f .env ]]; then
  cp .env.example .env
fi
if [[ -z "${DATABASE_URL:-}" ]]; then
  set -a
  # shellcheck source=/dev/null
  source .env
  set +a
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

echo "Setup complete. Run: pnpm dev"