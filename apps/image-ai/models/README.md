# Local model weights (offline inference)

Place ONNX files here. Filenames must match `../models.yaml` and `manifest.json`.

| File | Model id | Required | How to get |
|------|----------|----------|------------|
| `u2net.onnx` | `rembg-u2net` | **yes** | `pnpm image-ai:models` |
| `realesrgan-x4plus-anime.onnx` | `realesrgan-x4plus-anime` | no | `pnpm image-ai:models realesrgan-x4plus-anime --record` |
| `realesrgan-x4plus.onnx` | `realesrgan-x4plus` | no | `pnpm image-ai:models realesrgan-x4plus --record` |
| `realesr-animevideov3.onnx` | `realesr-animevideov3` | no | `pnpm image-ai:models -- realesr-animevideov3` |

**Weights are gitignored** (`*.onnx`). Download at setup / Docker build only — never during HTTP request handling.

```bash
# From repo root
pnpm image-ai:models          # required (u2net)
pnpm image-ai:models -- --all # u2net + all Real-ESRGAN ONNX (pinned URLs+sha256)
pnpm image-ai:models:list
pnpm image-ai:models:verify
pnpm image-ai:smoke           # offline rembg + active upscale (IMAGE_AI_OFFLINE=1)
```

See [docs/AI_MODELS.md](../../../docs/AI_MODELS.md).
