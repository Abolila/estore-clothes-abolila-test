#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

# Shared init: env files, dependencies, Postgres, Prisma, safe seed when empty.
bash scripts/init-project.sh

# Local free image-ai weights (u2net + Real-ESRGAN) — setup-time only; inference stays offline
pnpm image-ai:models -- --all || echo "WARN: image-ai model download skipped (network?); run pnpm image-ai:models -- --all later"
pnpm visual-search:seed || echo "WARN: visual search embeddings skipped"

echo "Setup complete. Run: pnpm dev"
echo "Optional image AI: cd apps/image-ai && pip install -r requirements.txt && IMAGE_AI_API_KEY=<your-key> python main.py"
echo "  or: docker compose up -d --build image-ai"
