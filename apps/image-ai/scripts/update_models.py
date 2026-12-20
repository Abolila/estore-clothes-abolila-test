#!/usr/bin/env python3
"""Download / refresh local free model weights for apps/image-ai.

Setup-time only. Inference never calls this script and never fetches the network.

Examples:
  python apps/image-ai/scripts/update_models.py --list
  python apps/image-ai/scripts/update_models.py                 # required models
  python apps/image-ai/scripts/update_models.py rembg-u2net
  python apps/image-ai/scripts/update_models.py --all
  python apps/image-ai/scripts/update_models.py --verify
  python apps/image-ai/scripts/update_models.py realesrgan-x4plus-anime --record
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
import tempfile
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional


ROOT = Path(__file__).resolve().parents[1]
MODELS_DIR = ROOT / "models"
MANIFEST_PATH = MODELS_DIR / "manifest.json"


def load_manifest() -> Dict[str, Any]:
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def save_manifest(data: Dict[str, Any]) -> None:
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def file_hash(path: Path, algo: str) -> str:
    h = hashlib.new(algo)
    with open(path, "rb") as f:
        while True:
            chunk = f.read(1024 * 1024)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def find_model(manifest: Dict[str, Any], model_id: str) -> Optional[Dict[str, Any]]:
    for m in manifest.get("models") or []:
        if m["id"] == model_id:
            return m
    return None


def status_line(model: Dict[str, Any]) -> str:
    dest = MODELS_DIR / model["filename"]
    present = dest.is_file()
    ok = False
    detail = "missing"
    if present:
        detail = f"{dest.stat().st_size} bytes"
        expected_sha = model.get("sha256")
        expected_md5 = model.get("md5")
        if expected_sha:
            got = file_hash(dest, "sha256")
            ok = got == expected_sha
            detail = "ok" if ok else f"sha256 mismatch (got {got[:12]}…)"
        elif expected_md5:
            got = file_hash(dest, "md5")
            ok = got == expected_md5
            detail = "ok" if ok else f"md5 mismatch (got {got})"
        else:
            ok = True
            detail = "present (no pinned checksum)"
    req = "required" if model.get("required") else "optional"
    return f"{model['id']:28} [{req:8}] present={present} {detail}"


def verify_model(model: Dict[str, Any], strict: bool = True) -> bool:
    dest = MODELS_DIR / model["filename"]
    if not dest.is_file():
        if model.get("required") or strict:
            print(f"FAIL {model['id']}: missing {dest}", file=sys.stderr)
            return False
        print(f"SKIP {model['id']}: optional file missing")
        return True

    expected_sha = model.get("sha256")
    expected_md5 = model.get("md5")
    if expected_sha:
        got = file_hash(dest, "sha256")
        if got != expected_sha:
            print(f"FAIL {model['id']}: sha256 {got} != {expected_sha}", file=sys.stderr)
            return False
    elif expected_md5:
        got = file_hash(dest, "md5")
        if got != expected_md5:
            print(f"FAIL {model['id']}: md5 {got} != {expected_md5}", file=sys.stderr)
            return False
    print(f"OK   {model['id']}: {dest.name}")
    return True


def download_model(model: Dict[str, Any], record: bool = False, optional_skip: bool = False) -> bool:
    url = model.get("url")
    if not url:
        msg = (
            f"{model['id']}: no download URL — place {model['filename']} "
            f"into {MODELS_DIR} manually"
        )
        if optional_skip and not model.get("required"):
            print(f"SKIP {msg}")
            return True
        print(f"FAIL {msg}", file=sys.stderr)
        return False

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    dest = MODELS_DIR / model["filename"]
    print(f"Downloading {model['id']} from {url}")
    print(f"  → {dest}")

    try:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "abolila-image-ai-model-update/1.0"},
        )
        with urllib.request.urlopen(req, timeout=300) as resp:
            total = resp.headers.get("Content-Length")
            total_i = int(total) if total and total.isdigit() else None
            with tempfile.NamedTemporaryFile(dir=MODELS_DIR, delete=False) as tmp:
                tmp_path = Path(tmp.name)
                written = 0
                while True:
                    chunk = resp.read(1024 * 1024)
                    if not chunk:
                        break
                    tmp.write(chunk)
                    written += len(chunk)
                    if total_i:
                        pct = 100.0 * written / total_i
                        print(f"\r  {written / (1024 * 1024):.1f} / {total_i / (1024 * 1024):.1f} MiB ({pct:.0f}%)", end="", flush=True)
                print()
    except urllib.error.URLError as exc:
        print(f"FAIL {model['id']}: download error: {exc}", file=sys.stderr)
        return False

    md5 = file_hash(tmp_path, "md5")
    sha256 = file_hash(tmp_path, "sha256")

    expected_md5 = model.get("md5")
    expected_sha = model.get("sha256")
    if expected_sha and sha256 != expected_sha:
        tmp_path.unlink(missing_ok=True)
        print(f"FAIL {model['id']}: sha256 mismatch after download", file=sys.stderr)
        print(f"  expected {expected_sha}", file=sys.stderr)
        print(f"  got      {sha256}", file=sys.stderr)
        return False
    if expected_md5 and md5 != expected_md5:
        tmp_path.unlink(missing_ok=True)
        print(f"FAIL {model['id']}: md5 mismatch after download", file=sys.stderr)
        print(f"  expected {expected_md5}", file=sys.stderr)
        print(f"  got      {md5}", file=sys.stderr)
        return False

    tmp_path.replace(dest)
    print(f"OK   {model['id']}: wrote {dest.name} ({dest.stat().st_size} bytes)")
    print(f"     md5={md5}")
    print(f"     sha256={sha256}")

    if record and (not expected_md5 or not expected_sha):
        manifest = load_manifest()
        entry = find_model(manifest, model["id"])
        if entry is not None:
            entry["md5"] = md5
            entry["sha256"] = sha256
            save_manifest(manifest)
            print(f"     recorded checksums in {MANIFEST_PATH.name}")

    return True


def select_models(
    manifest: Dict[str, Any],
    names: List[str],
    all_models: bool,
    required_only: bool,
) -> List[Dict[str, Any]]:
    models: List[Dict[str, Any]] = list(manifest.get("models") or [])
    if names:
        selected = []
        for name in names:
            m = find_model(manifest, name)
            if m is None:
                known = ", ".join(x["id"] for x in models)
                raise SystemExit(f"Unknown model '{name}'. Known: {known}")
            selected.append(m)
        return selected
    if all_models:
        return models
    if required_only:
        return [m for m in models if m.get("required")]
    return [m for m in models if m.get("required")]


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "models",
        nargs="*",
        help="Model id(s) from models/manifest.json (default: required only)",
    )
    parser.add_argument("--list", action="store_true", help="List catalog + local status")
    parser.add_argument("--all", action="store_true", help="Download every model that has a URL")
    parser.add_argument("--verify", action="store_true", help="Verify local files against checksums")
    parser.add_argument(
        "--record",
        action="store_true",
        help="After a successful download, write md5/sha256 into manifest.json",
    )
    args = parser.parse_args(argv)

    if not MANIFEST_PATH.is_file():
        print(f"Manifest not found: {MANIFEST_PATH}", file=sys.stderr)
        return 1

    manifest = load_manifest()

    if args.list:
        for m in manifest.get("models") or []:
            print(status_line(m))
        return 0

    selected = select_models(
        manifest,
        args.models,
        all_models=args.all,
        required_only=not args.models and not args.all,
    )

    if args.verify:
        ok = True
        for m in selected if args.models or args.all else (manifest.get("models") or []):
            if not verify_model(m, strict=bool(m.get("required")) or bool(args.models)):
                ok = False
        return 0 if ok else 1

    if not selected:
        print("No models selected.")
        return 0

    ok = True
    # --all: skip optional models that still lack a URL instead of failing the batch
    skip_missing_url = bool(args.all) and not args.models
    for m in selected:
        if not download_model(m, record=args.record, optional_skip=skip_missing_url):
            ok = False
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
