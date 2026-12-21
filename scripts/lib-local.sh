#!/usr/bin/env bash
# Shared helpers for local init / cleanup. Never print secret values.

set -euo pipefail

abolila_root() {
  local here
  here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
  printf '%s\n' "$here"
}

abolila_log() {
  printf '%s\n' "$*"
}

abolila_warn() {
  printf 'WARN: %s\n' "$*" >&2
}

abolila_die() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

# Upsert KEY=value in an env file. Values are not echoed.
abolila_set_env_key() {
  local file="$1" key="$2" value="$3"
  python3 - "$file" "$key" "$value" <<'PY'
import pathlib, sys
path = pathlib.Path(sys.argv[1])
key = sys.argv[2]
value = sys.argv[3]
text = path.read_text() if path.exists() else ""
lines = text.splitlines()
found = False
out = []
for line in lines:
    if line.startswith(key + "="):
        out.append(f"{key}={value}")
        found = True
    else:
        out.append(line)
if not found:
    if out and out[-1] != "":
        out.append("")
    out.append(f"{key}={value}")
path.write_text("\n".join(out) + "\n")
PY
}

abolila_env_value() {
  local file="$1" key="$2"
  python3 - "$file" "$key" <<'PY'
import pathlib, sys
path = pathlib.Path(sys.argv[1])
key = sys.argv[2]
if not path.exists():
    raise SystemExit(0)
for line in path.read_text().splitlines():
    if line.startswith(key + "="):
        print(line.split("=", 1)[1])
        break
PY
}

abolila_random_secret() {
  local n="${1:-32}"
  openssl rand -base64 48 | tr -d '/+=\n' | head -c "$n"
}

# Load .env then .env.local into the current shell without printing values.
abolila_load_env() {
  local root="$1"
  set -a
  if [[ -f "$root/.env" ]]; then
    # shellcheck source=/dev/null
    source "$root/.env"
  fi
  if [[ -f "$root/.env.local" ]]; then
    # shellcheck source=/dev/null
    source "$root/.env.local"
  fi
  set +a
}

abolila_chmod_private() {
  local f
  for f in "$@"; do
    if [[ -f "$f" ]]; then
      chmod 600 "$f" || true
    fi
  done
}
