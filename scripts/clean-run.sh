#!/usr/bin/env bash
# Safe local cleanup so a website start can run cleanly.
# Clears stale Next.js output (dev), caches, and temporary run files.
# Never deletes the database, uploaded product images, orders, or other store data.
#
# Usage:
#   bash scripts/clean-run.sh              # same as --mode=dev
#   bash scripts/clean-run.sh --mode=dev   # before `next dev`
#   bash scripts/clean-run.sh --mode=start # before `next start` (keeps production .next)
#   SKIP_CLEAN=1 pnpm dev                  # skip this cleanup
#
# Shop data wipe is a different command: bash scripts/reset-shop.sh

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

MODE="dev"
for arg in "$@"; do
  case "$arg" in
    --mode=dev|--mode=start) MODE="${arg#--mode=}" ;;
    --dev) MODE="dev" ;;
    --start) MODE="start" ;;
    -h|--help)
      sed -n '2,14p' "$0"
      exit 0
      ;;
    *)
      printf 'ERROR: unknown argument: %s\n' "$arg" >&2
      exit 1
      ;;
  esac
done

if [[ "${SKIP_CLEAN:-}" == "1" ]]; then
  printf 'clean-run: skipped (SKIP_CLEAN=1)\n'
  exit 0
fi

removed=0

remove_path() {
  local path="$1"
  if [[ -e "$path" || -L "$path" ]]; then
    rm -rf "$path"
    printf 'clean-run: removed %s\n' "$path"
    removed=$((removed + 1))
  fi
}

# Stale process left on the store port from this checkout only.
stop_stale_next() {
  local port="${PORT:-3000}"
  local pids="" pid cwd cmd
  if command -v lsof >/dev/null 2>&1; then
    pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
  elif command -v fuser >/dev/null 2>&1; then
    pids="$(fuser "${port}/tcp" 2>/dev/null || true)"
  fi
  [[ -z "${pids// }" ]] && return 0
  for pid in $pids; do
    [[ "$pid" =~ ^[0-9]+$ ]] || continue
    cwd="$(readlink -f "/proc/$pid/cwd" 2>/dev/null || true)"
    cmd="$(tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null || true)"
    if [[ "$cwd" == "$ROOT" && "$cmd" == *next* ]]; then
      printf 'clean-run: stopping stale Next.js pid %s on port %s\n' "$pid" "$port"
      kill "$pid" 2>/dev/null || true
      sleep 1
      if kill -0 "$pid" 2>/dev/null; then
        kill -9 "$pid" 2>/dev/null || true
      fi
      removed=$((removed + 1))
    fi
  done
}

printf 'clean-run: mode=%s (store data is kept)\n' "$MODE"

stop_stale_next

# Temporary run files and local caches. Keep node_modules itself.
remove_path "$ROOT/tmp"
remove_path "$ROOT/temp"
remove_path "$ROOT/.tmp"
remove_path "$ROOT/.cache"
remove_path "$ROOT/.turbo"
remove_path "$ROOT/.swc"
remove_path "$ROOT/node_modules/.cache"
remove_path "$ROOT/.eslintcache"
remove_path "$ROOT/.stylelintcache"
remove_path "$ROOT/tsconfig.tsbuildinfo"
remove_path "$ROOT/.abolila-dev.pid"
remove_path "$ROOT/.abolila-start.pid"

# Next / test leftovers that can make a fresh start fail.
remove_path "$ROOT/.next-dev.pid"
find "$ROOT" -maxdepth 1 -name '.abolila-count-*.mjs' -type f -print -delete 2>/dev/null || true

if [[ -d "$ROOT/logs" ]]; then
  find "$ROOT/logs" -type f \( -name '*.log' -o -name '*.pid' \) -print -delete 2>/dev/null || true
fi

if [[ "$MODE" == "dev" ]]; then
  # Dev rebuilds .next; a leftover production or crashed turbopack tree often blocks `next dev`.
  remove_path "$ROOT/.next"
  remove_path "$ROOT/out"
else
  # `next start` needs the production build. Drop only the rebuildable cache.
  if [[ -d "$ROOT/.next/cache" ]]; then
    remove_path "$ROOT/.next/cache"
  fi
  if [[ ! -f "$ROOT/.next/BUILD_ID" ]]; then
    printf 'clean-run: no production BUILD_ID in .next — run `pnpm build` before `pnpm start`\n'
  fi
fi

# Preserved on purpose (never removed here):
#   .env / .env.local, node_modules, prisma schema, PostgreSQL data,
#   public/uploads, public/images, backups, orders and catalog in the database.

printf 'clean-run: done (%s path(s) cleared or processes stopped)\n' "$removed"
printf 'clean-run: preserved database, uploads, product images, .env, and node_modules\n'
