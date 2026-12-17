#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env.local ]]; then
  cp .env.example .env.local
fi

corepack enable
pnpm install

# PostgreSQL from the repo's docker-compose.yml (Docker-outside-of-docker in Codespaces).
docker compose up -d --wait db

pnpm exec prisma generate
pnpm exec prisma db push

echo "Setup complete. Run: pnpm dev"