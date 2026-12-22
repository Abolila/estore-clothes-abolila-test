# Local model weights (offline inference)

Place ONNX files here. Filenames must match `../models.yaml` and `manifest.json`.

| File | Model id | Required | License | How to get |
|------|----------|----------|---------|------------|
| `u2net.onnx` | `rembg-u2net` | **yes** | Apache-2.0 (U²-Net); rembg MIT | `pnpm image-ai:models` |
| `clip-vit-b32-vision.onnx` | `clip-vit-b32-vision` | **yes** | MIT (OpenAI CLIP; Xenova ONNX) | `pnpm image-ai:models` |
| `clip-vit-b32-text.onnx` | `clip-vit-b32-text` | **yes** | MIT (OpenAI CLIP; Xenova ONNX) | `pnpm image-ai:models` |
| `clip-vocab.json` | `clip-vocab` | **yes** | MIT | `pnpm image-ai:models` |
| `clip-merges.txt` | `clip-merges` | **yes** | MIT | `pnpm image-ai:models` |
| `realesrgan-x4plus-anime.onnx` | `realesrgan-x4plus-anime` | no | BSD-3-Clause | `pnpm image-ai:models realesrgan-x4plus-anime --record` |
| `realesrgan-x4plus.onnx` | `realesrgan-x4plus` | no | BSD-3-Clause | `pnpm image-ai:models realesrgan-x4plus --record` |
| `realesr-animevideov3.onnx` | `realesr-animevideov3` | no | BSD-3-Clause | `pnpm image-ai:models -- realesr-animevideov3` |

**Weights are gitignored** (`*.onnx`, and CLIP tokenizer files). Download at setup / Docker build only — never during HTTP request handling. Do not commit weight files.

```bash
# From repo root
pnpm image-ai:models          # required (u2net + CLIP vision/text + tokenizer)
pnpm image-ai:models -- --all # u2net + CLIP + all Real-ESRGAN ONNX (pinned URLs+sha256)
pnpm visual-search:seed       # embed catalog product photos locally
pnpm image-ai:models:list
pnpm image-ai:models:verify
pnpm image-ai:smoke           # offline rembg + active upscale (IMAGE_AI_OFFLINE=1)
```

See [docs/AI_MODELS.md](../../../docs/AI_MODELS.md).
