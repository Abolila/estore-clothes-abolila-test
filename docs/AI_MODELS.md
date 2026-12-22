# أبوليلى (ABOLILA) — local free AI models (offline)

Store brand: **أبوليلى** (Arabic, one word) · **אבוליילי** (Hebrew).

The image-ai service runs **CPU-only**, with **no PyTorch**, **no GPU requirement**, and **no paid or online model APIs at inference time**.

Weights are vendored under `apps/image-ai/models/` (gitignored ONNX files). Download them at **setup / Docker build** with the update script. With `IMAGE_AI_OFFLINE=1` (default), rembg **never** auto-downloads u2net during a request.

## Quick start (local / Codespaces)

```bash
# From repo root — required u2net + CLIP vision + all free Real-ESRGAN ONNX (pinned URLs+sha256)
pnpm image-ai:models -- --all
pnpm image-ai:models:verify
pnpm image-ai:smoke
pnpm visual-search:seed   # catalog photo embeddings (local CLIP, no cloud)

# Start the service
cd apps/image-ai && IMAGE_AI_API_KEY=dev-key IMAGE_AI_OFFLINE=1 python main.py
```

Or via Docker Compose (bakes u2net + Real-ESRGAN at image build):

```bash
docker compose up -d --build image-ai
```

Point the Next app at it:

```env
IMAGE_AI_URL=http://localhost:8000
IMAGE_AI_API_KEY=dev-key
# IMAGE_AI_OFFLINE is set inside the image-ai container (default 1)
```

## Update one model by name

```bash
pnpm image-ai:models -- rembg-u2net
pnpm image-ai:models -- realesrgan-x4plus-anime --record
pnpm image-ai:models:list
pnpm image-ai:models:verify
```

Equivalent:

```bash
python apps/image-ai/scripts/update_models.py rembg-u2net
python apps/image-ai/scripts/update_models.py --list
```

After replacing an ONNX file on a running server:

```bash
curl -X POST "$IMAGE_AI_URL/api/models/reload" \
  -H "X-Image-Ai-Api-Key: $IMAGE_AI_API_KEY"
```

Admin **Local AI models** panel (`/admin/ai`) shows the same catalog + service online/offline status. Use **Reload config** after drop-ins.

## Why Real-ESRGAN (optional)

| Criterion | Real-ESRGAN ONNX | Alternatives considered |
|-----------|------------------|-------------------------|
| License | BSD-3-Clause, free commercial use | Many anime tools are NC-only or unclear |
| Origin | Tencent ARC (mainland China OSS) | Western stacks often pull in torch/CUDA |
| CPU path | Community ONNX + **onnxruntime** (already used by rembg) | Official Real-ESRGAN wants torch + GPU/NCNN |
| Animation / anime | Dedicated **x4plus anime** checkpoints | Photo-only SR models add little for stylized assets |

**Recommended optional default:** `realesrgan-x4plus-anime.onnx`.

Also supported (same drop-in folder):

- `realesrgan-x4plus.onnx` — general fashion/product photos
- `realesr-animevideov3.onnx` — compact anime-video v3 (pinned in `manifest.json`)

We do **not** commit weight files to git (size). Use the script, Docker build stage, or git-LFS if your team prefers.

## Configuration files

| File | Purpose |
|------|---------|
| `apps/image-ai/models/manifest.json` | Download URLs + md5/sha256 for the update script |
| `apps/image-ai/models.yaml` | Runtime catalog, defaults, paths (committed) |
| `apps/image-ai/models.local.yaml` | Active model overrides from the API (gitignored) |
| `apps/image-ai/models/*.onnx` | Vendored weights (gitignored via `*.onnx`) |
| `config/image-ai-models.json` | Admin UI mirror of active engines |

## Environment

| Variable | Default | Meaning |
|----------|---------|---------|
| `IMAGE_AI_OFFLINE` | `1` | Refuse rembg/network weight fetches at inference; require local `u2net.onnx` |
| `IMAGE_AI_MODELS_DIR` | `apps/image-ai/models` | Override weights directory |
| `U2NET_HOME` / `REMBG_HOME` | models dir | Legacy rembg search path (set automatically) |
| `IMAGE_AI_URL` | — | Next.js → FastAPI base URL |
| `IMAGE_AI_API_KEY` | — | Shared secret for `/api/*` |

## API

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Includes `offline`, `local_weights` (`u2net_present`, `clip_present`, path) |
| `POST` | `/api/embed` | Local CLIP image embedding (multipart `file`); offline ONNX only |
| `GET` | `/api/models` | List models, `file_present`, `usable`, checksums |
| `POST` | `/api/models/activate` | Body: `{"capability":"upscale","model_id":"realesrgan-x4plus-anime"}` |
| `POST` | `/api/models/reload` | Re-read YAML after editing files or adding ONNX |

Capabilities: `upscale` (Pillow or ONNX), `background` (`rembg-u2net` when `u2net.onnx` is present), and `embed` (`clip-vit-b32-vision` for photo search).

## Offline mode (live / Codespaces)

1. Run `pnpm image-ai:models` once (or build the `image-ai` Docker image).
2. Start image-ai with `IMAGE_AI_OFFLINE=1` (default in Dockerfile).
3. Set `IMAGE_AI_URL` + `IMAGE_AI_API_KEY` on the Next app.
4. Confirm `GET /health` → `"offline": true`, `"u2net_present": true`.
5. Background removal uses `rembg` **`u2net_custom`** with the local path — **no HuggingFace / GitHub / CDN calls** during requests.

If `u2net.onnx` is missing while offline, `/health` reports `degraded` and remove-background returns an error telling you to run the update script. Pillow enhance/upscale still work.

## Default behavior

```yaml
active:
  upscale: realesrgan-x4plus-anime   # falls back to Pillow if ONNX missing
  background: rembg-u2net
```

When Real-ESRGAN weights are present (`pnpm image-ai:models -- --all`), `/api/upscale`, `/api/enhance` (with `upscale=true`), and the **enhanced** variation use the active ONNX model. If the file is missing, the registry falls back to Pillow LANCZOS automatically.

Background removal needs the required local file: `models/u2net.onnx` (never downloaded at request time when `IMAGE_AI_OFFLINE=1`).

## Photo similarity search (CLIP)

Shoppers can photograph or upload a product on `/search` (header camera). The Next.js store embeds the query **locally** with quantized CLIP ViT-B/32 ONNX (`clip-vit-b32-vision.onnx`) and ranks catalog products by cosine similarity. No cloud vision API is called at query time.

```bash
pnpm image-ai:models                 # downloads required u2net + CLIP vision/text + tokenizer
pnpm visual-search:seed              # write ProductVisualEmbedding rows
```

Warehouse receiving uses the same local CLIP pair for clothing type, plus U²-Net (`u2net.onnx`) to count separated foreground items. Inference never downloads weights.

## Receiving count/type weights (setup download)

`pnpm image-ai:models` downloads the **required** files below. Confirmed 22 Dec 2026: every required URL returned the pinned checksum. Weight files stay gitignored (`*.onnx`, plus `clip-vocab.json` and `clip-merges.txt`). Do not commit them.

| File | License | Origin |
|------|---------|--------|
| `clip-vit-b32-vision.onnx` | MIT | OpenAI CLIP ViT-B/32, Xenova ONNX export (`Xenova/clip-vit-base-patch32`) |
| `clip-vit-b32-text.onnx` | MIT | same |
| `clip-vocab.json` | MIT | same tokenizer files |
| `clip-merges.txt` | MIT | same tokenizer files |
| `u2net.onnx` | Apache-2.0 | U²-Net (`xuebinqin/U-2-Net`), packaged by rembg (rembg code is MIT) |

Optional Real-ESRGAN ONNX files are **not** required for receiving count/type. `pnpm image-ai:models` leaves them absent unless `--all` is passed.

OpenAI’s CLIP model card notes that CLIP was released as a research model and that unconstrained deployment needs in-domain testing. The software and weights themselves are MIT. Receiving treats CLIP type as an approximate staff hint, then requires a confirmed count before stock commit.

Update CLIP later: `pnpm image-ai:models -- clip-vit-b32-vision` then `pnpm visual-search:seed -- --force`.

The image-ai service also exposes `POST /api/embed` for the same local encoder. Storefront search does **not** need the Python process: Next uses `onnxruntime-node` against the same weights file.

## Not in scope

Paid cloud providers (Kling, Runway, etc.) and any online inference APIs.
