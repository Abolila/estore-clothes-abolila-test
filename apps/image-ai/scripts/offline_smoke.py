#!/usr/bin/env python3
"""Smoke-test offline local inference (no network during rembg load / remove).

Requires: pip install -r apps/image-ai/requirements.txt
          pnpm image-ai:models   # u2net.onnx present
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

os.environ["IMAGE_AI_OFFLINE"] = "1"
os.environ["IMAGE_AI_ROOT"] = str(ROOT)
os.environ["IMAGE_AI_MODELS_DIR"] = str(ROOT / "models")
os.environ["U2NET_HOME"] = str(ROOT / "models")
os.environ["REMBG_HOME"] = str(ROOT / "models")


class _BlockPoochAndUrlopen:
    """Ensure rembg/pooch cannot fetch weights during inference."""

    def __enter__(self):
        import urllib.request

        self._urlopen = urllib.request.urlopen

        def blocked(*_a, **_k):
            raise RuntimeError("Network blocked during offline smoke test")

        urllib.request.urlopen = blocked  # type: ignore[assignment]
        try:
            import pooch

            self._pooch = pooch
            self._retrieve = pooch.retrieve
            pooch.retrieve = blocked  # type: ignore[assignment]
        except ImportError:
            self._pooch = None
        return self

    def __exit__(self, *exc):
        import urllib.request

        urllib.request.urlopen = self._urlopen  # type: ignore[assignment]
        if self._pooch is not None:
            self._pooch.retrieve = self._retrieve  # type: ignore[assignment]
        return False


def main() -> int:
    from PIL import Image

    from services.background_removal import BackgroundRemovalService, BackgroundType
    from services.local_paths import offline_mode, u2net_onnx_path
    from services.model_registry import ModelRegistry

    if not offline_mode():
        print("FAIL: IMAGE_AI_OFFLINE should be enabled", file=sys.stderr)
        return 1

    path = u2net_onnx_path()
    if not path.is_file():
        print(f"FAIL: missing {path} — run pnpm image-ai:models", file=sys.stderr)
        return 1

    registry = ModelRegistry.from_env()
    rembg = registry.get_model("rembg-u2net")
    if rembg is None or not registry.is_usable(rembg):
        print("FAIL: rembg-u2net not usable in registry", file=sys.stderr)
        return 1

    img = Image.new("RGB", (64, 64), (240, 240, 240))
    # draw a dark square so fallback/heuristic also has signal
    for x in range(16, 48):
        for y in range(16, 48):
            img.putpixel((x, y), (20, 20, 180))

    svc = BackgroundRemovalService()
    # Load local ONNX first (disk only), then prove inference needs no HTTP.
    if not svc.local_model_ready:
        print(f"FAIL: could not load local model: {svc.load_error}", file=sys.stderr)
        return 1

    with _BlockPoochAndUrlopen():
        out = svc.remove_background(img, background_type=BackgroundType.TRANSPARENT)

    if out.mode != "RGBA":
        print(f"FAIL: expected RGBA, got {out.mode}", file=sys.stderr)
        return 1

    print("OK offline smoke: rembg-u2net local inference (HTTP/pooch blocked)")
    print(f"  model={svc.local_model_path}")
    print(f"  output={out.size} {out.mode}")
    status = registry.offline_status()
    print(f"  offline_status={status}")

    # Real-ESRGAN path when weights are present (still offline / no network).
    from services.upscaling import UpscalingService

    up = UpscalingService(registry=registry)
    active = registry.active_upscale_model()
    print(f"  active_upscale={active.id} backend={active.backend}")
    with _BlockPoochAndUrlopen():
        upscaled = up.upscale(img.convert("RGB"), scale=2, sharpen=False)
    expected = (img.width * 2, img.height * 2)
    if upscaled.size != expected:
        print(f"FAIL: upscale size {upscaled.size} != {expected}", file=sys.stderr)
        return 1
    if active.backend == "onnx":
        print(f"OK offline smoke: Real-ESRGAN upscale via {active.id}")
    else:
        print(f"OK offline smoke: Pillow upscale (no Real-ESRGAN ONNX active)")

    from services.clip_embed import get_clip_embed_service
    from services.local_paths import clip_onnx_path

    clip_path = clip_onnx_path()
    if not clip_path.is_file():
        print(f"FAIL: missing {clip_path} — run pnpm image-ai:models", file=sys.stderr)
        return 1
    clip = get_clip_embed_service()
    with _BlockPoochAndUrlopen():
        vec = clip.embed_image(img)
    if len(vec) != 512:
        print(f"FAIL: CLIP dim {len(vec)} != 512", file=sys.stderr)
        return 1
    print("OK offline smoke: CLIP vision embedding (HTTP/pooch blocked)")
    print(f"  model={clip_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
