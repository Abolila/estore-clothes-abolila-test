#!/usr/bin/env bash
# Explicit shop reset. This is NOT part of website start or init.
# Wipes the local database so a later init can seed a fresh catalog.
# Requires a clear confirmation. Does not print secrets.
#
# Usage:
#   bash scripts/reset-shop.sh
#   CONFIRM_SHOP_RESET=YES-RESET-ABOLILA bash scripts/reset-shop.sh
#   CONFIRM_SHOP_RESET=YES-RESET-ABOLILA bash scripts/reset-shop.sh --uploads
#
# Default keeps uploaded files. Pass --uploads to also empty public/uploads
# (product photos under public/images are still kept).

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
# shellcheck source=scripts/lib-local.sh
source "$ROOT/scripts/lib-local.sh"

WIPE_UPLOADS=0
for arg in "$@"; do
  case "$arg" in
    --uploads) WIPE_UPLOADS=1 ;;
    -h|--help)
      sed -n '2,16p' "$0"
      exit 0
      ;;
    *)
      abolila_die "unknown argument: $arg"
      ;;
  esac
done

CONFIRM_PHRASE="YES-RESET-ABOLILA"

abolila_log "reset-shop: this deletes orders, products, customers, and other rows in the local database."
abolila_log "reset-shop: it does not run as part of pnpm dev / pnpm start / pnpm init:store."
if [[ "$WIPE_UPLOADS" == "1" ]]; then
  abolila_log "reset-shop: --uploads will also empty public/uploads (public/images product photos stay)."
else
  abolila_log "reset-shop: public/uploads and public/images are kept."
fi

confirmed="${CONFIRM_SHOP_RESET:-}"
if [[ "$confirmed" != "$CONFIRM_PHRASE" ]]; then
  if [[ -t 0 ]]; then
    printf 'Type %s to confirm: ' "$CONFIRM_PHRASE"
    read -r confirmed
  fi
fi

if [[ "$confirmed" != "$CONFIRM_PHRASE" ]]; then
  abolila_die "reset refused. Re-run with CONFIRM_SHOP_RESET=${CONFIRM_PHRASE} or type that phrase when prompted."
fi

abolila_load_env "$ROOT"
if [[ -z "${DATABASE_URL:-}" ]]; then
  abolila_die "DATABASE_URL is not set. Run pnpm init:store first, or set .env."
fi

abolila_log "reset-shop: applying prisma db push --force-reset"
pnpm exec prisma db push --force-reset --skip-generate

if [[ "$WIPE_UPLOADS" == "1" ]]; then
  mkdir -p public/uploads
  find public/uploads -mindepth 1 ! -name '.gitkeep' -exec rm -rf {} +
  abolila_log "reset-shop: emptied public/uploads"
fi

abolila_log "reset-shop: database reset complete. Run pnpm init:store to seed a fresh catalog."
