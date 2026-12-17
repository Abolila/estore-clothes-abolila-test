# أبوليلى (ABOLILA) — optional local AI models

Store brand: **أبوليلى** (Arabic, one word) · **אבוליילי** (Hebrew).

The image-ai service defaults to **rembg + Pillow on CPU** only. There is **no PyTorch**, **no GPU requirement**, and **no paid or online model APIs**. Everything runs on your VPS.

Optional super-resolution uses **Chinese open-source** weights from **Tencent ARC Real-ESRGAN** ([BSD-3-Clause](https://github.com/xinntao/Real-ESRGAN/blob/master/LICENSE)). You add ONNX files locally; if they are missing, upscaling stays on Pillow LANCZOS and the store keeps running.

## Why Real-ESRGAN (and which variant)

| Criterion | Real-ESRGAN ONNX | Alternatives considered |
|-----------|------------------|-------------------------|
| License | BSD-3-Clause, free commercial use | Many anime tools are NC-only or unclear |
| Origin | Tencent ARC (mainland China OSS) | Western stacks often pull in torch/CUDA |
| CPU path | Community ONNX + **onnxruntime** (already used by rembg) | Official Real-ESRGAN wants torch + GPU/NCNN |
| Animation / anime | Dedicated **x4plus anime** and **anime video v3** checkpoints | Photo-only SR models add little for stylized assets |

**Recommended optional default:** `realesrgan-x4plus-anime.onnx` — smallest practical niche for “animation” product art, still useful for photos, and CPU-tiled inference keeps RAM bounded on Hostinger-class VPS.

Also supported (same drop-in folder, same license):

- `realesrgan-x4plus.onnx` — general fashion/product photos
- `realesr-animevideov3.onnx` — sharper temporal prior when you export frames from animated WebP/GIF

We do **not** ship weight files in git (size + policy). You convert or obtain ONNX exports yourself and copy them into `apps/image-ai/models/`.

## Configuration files

| File | Purpose |
|------|---------|
| `apps/image-ai/models.yaml` | Catalog, defaults, and paths (committed) |
| `apps/image-ai/models.local.yaml` | Active model overrides from the API (gitignored) |
| `apps/image-ai/models/*.onnx` | Your drop-in weights (gitignored via `*.onnx`) |

## API (no code deploy to switch models)

Base URL: image-ai service (default `http://localhost:8000`).

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/models` | List models, `file_present`, `usable`, and what is active |
| `POST` | `/api/models/activate` | Body: `{"capability":"upscale","model_id":"realesrgan-x4plus-anime"}` |
| `POST` | `/api/models/reload` | Re-read YAML after you edit files or add ONNX on disk |

Capabilities today: `upscale` (Pillow or ONNX) and `background` (`rembg-u2net` builtin).

Example:

```bash
# After copying ONNX into apps/image-ai/models/
curl -X POST http://localhost:8000/api/models/reload
curl -X POST http://localhost:8000/api/models/activate \
  -H 'Content-Type: application/json' \
  -d '{"capability":"upscale","model_id":"realesrgan-x4plus-anime"}'
```

`POST /api/upscale` automatically uses the active upscale model. If ONNX fails or files are missing, it **falls back to Pillow** and logs a warning.

## Drop-in steps (production)

1. Export or download ONNX for the checkpoint names in `models.yaml` (input layout: NCHW RGB 0–1, 4× output — standard Real-ESRGAN ONNX convention).
2. Copy files into `apps/image-ai/models/` on the server (exact filenames).
3. `POST /api/models/reload`, then `POST /api/models/activate` for the model you want.
4. No container rebuild required unless you change Python code or `requirements.txt`.

## Operational notes

- **Memory:** tiled CPU inference (~256 px tiles) targets ~1 GB RAM budgets from the project brief.
- **Scale:** ONNX models are 4×; requesting 2× upscaling runs 4× then downsamples with LANCZOS.
- **Offline:** rembg may download u2net ONNX on first background removal unless you pre-cache rembg models; optional Real-ESRGAN files are entirely local once copied.
- **Security:** no outbound inference APIs; only your files on disk.

## Default behavior (nothing installed)

```yaml
active:
  upscale: pillow-lanczos
  background: rembg-u2net
```

This matches the أبوليلى requirement: **the storefront and admin work with zero optional model files.**