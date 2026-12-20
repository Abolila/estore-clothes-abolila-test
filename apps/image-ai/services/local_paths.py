"""Resolve vendored model paths and offline / no-network inference policy."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Optional


def image_ai_root() -> Path:
    return Path(os.getenv("IMAGE_AI_ROOT", Path(__file__).resolve().parent.parent))


def models_dir() -> Path:
    override = os.getenv("IMAGE_AI_MODELS_DIR", "").strip()
    if override:
        return Path(override).expanduser().resolve()
    return (image_ai_root() / "models").resolve()


def offline_mode() -> bool:
    """
    When true (default), inference must use local files only — never rembg/pooch
    or HuggingFace/CDN downloads during request handling.
    Set IMAGE_AI_OFFLINE=0 to allow rembg's built-in fetch (not recommended).
    """
    raw = os.getenv("IMAGE_AI_OFFLINE", "1").strip().lower()
    return raw not in ("0", "false", "no", "off")


def u2net_onnx_path() -> Path:
    """Canonical path for rembg U²-Net weights under the vendored models dir."""
    return models_dir() / "u2net.onnx"


def clip_onnx_path() -> Path:
    """Canonical path for CLIP vision embeddings used by photo search."""
    return models_dir() / "clip-vit-b32-vision.onnx"


def require_local_file(path: Path, label: str) -> Path:
    resolved = path.expanduser().resolve()
    if not resolved.is_file():
        raise FileNotFoundError(
            f"{label} weights missing at {resolved}. "
            "Run: pnpm image-ai:models  (or python apps/image-ai/scripts/update_models.py) "
            "during setup — not at inference time."
        )
    return resolved


def configure_rembg_home(prefer: Optional[Path] = None) -> Path:
    """
    Point rembg legacy U2NET_HOME at our models dir so any accidental
    new_session('u2net') still looks locally first. Prefer u2net_custom instead.
    """
    home = prefer or models_dir()
    home.mkdir(parents=True, exist_ok=True)
    # rembg (older) reads U2NET_HOME; newer also honors REMBG_HOME.
    os.environ.setdefault("U2NET_HOME", str(home))
    os.environ.setdefault("REMBG_HOME", str(home))
    return home
