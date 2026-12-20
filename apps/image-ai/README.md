# ABOLILA Image AI Service (CPU-Only)

Image processing service for e-commerce product photos. Built with FastAPI and Pillow, designed to run on any VPS without GPU requirements.

## Features

- **Background Removal**: Remove backgrounds using rembg (CPU mode)
- **Image Upscaling**: High-quality upscaling with Pillow LANCZOS
- **Auto Enhancement**: Color correction, brightness, contrast, and sharpening
- **Batch Processing**: Process multiple images asynchronously
- **Multiple Formats**: Support for JPEG, PNG, and WebP
- **Fashion Optimized**: Special processing modes for clothing and product photos

## Requirements

- Python 3.11+
- No GPU required - works on any basic VPS

## Offline / local weights

Inference never downloads models when `IMAGE_AI_OFFLINE=1` (default).

```bash
# From repo root — required u2net + CLIP vision (~250MB) + optional Real-ESRGAN
pnpm image-ai:models
pnpm image-ai:models:verify
pnpm image-ai:smoke
```

See [docs/AI_MODELS.md](../../docs/AI_MODELS.md).

## Quick Start

### Installation

1. Create a virtual environment:

```bash
# Using venv
python -m venv venv
source venv/bin/activate  # Linux/Mac
venv\Scripts\activate     # Windows

# Or using conda
conda create -n image-ai python=3.11
conda activate image-ai
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Run the server:

```bash
# Development mode with auto-reload
RELOAD=true python main.py

# Or using uvicorn directly
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

4. Open API documentation at http://localhost:8000/docs

## API Endpoints

### Health Check

```
GET /health
```

Returns service health status and active model ids.

### Model catalog (optional ONNX drop-ins)

```
GET /api/models
POST /api/models/activate
POST /api/models/reload
```

See [docs/AI_MODELS.md](../../docs/AI_MODELS.md) for أبوليلى / Real-ESRGAN local weights (CPU, no torch).

### Enhance Image

```
POST /api/enhance
```

Apply multiple enhancements to an image:
- Background removal
- Upscaling (2x or 4x)
- Auto enhancement

**Parameters:**
- `file`: Image file (multipart/form-data)
- `remove_background`: boolean (default: false)
- `background_type`: transparent | white | black | custom
- `custom_color`: Hex color for custom background
- `upscale`: boolean (default: false)
- `upscale_factor`: 2 | 4
- `auto_enhance`: boolean (default: true)
- `output_format`: jpeg | png | webp
- `quality`: 1-100

### Remove Background

```
POST /api/remove-background
```

Remove background from an image using rembg (CPU mode).

**Parameters:**
- `file`: Image file
- `background_type`: transparent | white | black | custom
- `edge_refinement`: boolean (default: true)

### Upscale Image

```
POST /api/upscale
```

Upscale an image using Pillow LANCZOS resampling.

**Parameters:**
- `file`: Image file
- `scale`: 2 | 4
- `method`: lanczos | bicubic | bilinear (default: lanczos)

### Auto Enhance

```
POST /api/auto-enhance
```

Automatically enhance image quality using Pillow.

**Parameters:**
- `file`: Image file
- `fashion_mode`: boolean (optimized for clothing)

### Batch Processing

```
POST /api/batch
```

Process multiple images asynchronously.

**Parameters:**
- `files`: Multiple image files
- Same enhancement options as `/api/enhance`

**Returns:** Job ID for status tracking

```
GET /api/job/{job_id}
```

Check batch job status and get result URLs.

### Utilities

```
POST /api/thumbnail
```

Generate a thumbnail.

```
POST /api/compress
```

Compress image to target file size.

## Docker Deployment

### Build and Run

```bash
# Build
docker build -t abolila-image-ai .

# Run
docker run -p 8000:8000 abolila-image-ai
```

### Docker Compose

```yaml
version: '3.8'
services:
  image-ai:
    build: .
    ports:
      - "8000:8000"
    environment:
      - CORS_ORIGINS=http://localhost:3000
    healthcheck:
      test: ["CMD", "python", "-c", "import httpx; httpx.get('http://localhost:8000/health')"]
      interval: 30s
      timeout: 10s
      retries: 3
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `HOST` | Server host | `0.0.0.0` |
| `PORT` | Server port | `8000` |
| `RELOAD` | Enable auto-reload | `false` |
| `CORS_ORIGINS` | Allowed CORS origins (comma-separated) | localhost:3000 |
| `IMAGE_AI_API_KEY` | Required for `/api/*` | (unset → 503) |
| `IMAGE_AI_OFFLINE` | Block rembg/network weight fetches | `1` |
| `IMAGE_AI_MODELS_DIR` | Vendored ONNX directory | `./models` |

## Libraries Used

All free and CPU-compatible:

| Library | Purpose |
|---------|---------|
| `FastAPI` | Web framework |
| `Pillow` | Image processing, upscaling, enhancement |
| `rembg` | Background removal (uses ONNX Runtime for CPU) |
| `onnxruntime` | ML inference on CPU |
| `numpy` | Array operations |

## Platform-Specific Instructions

### Windows

```powershell
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

### macOS

```bash
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

### Linux (Ubuntu/Debian)

```bash
sudo apt update
sudo apt install python3.11 python3.11-venv python3.11-dev
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

## Integration Examples

### Python

```python
import httpx

async def enhance_image(file_path: str) -> bytes:
    async with httpx.AsyncClient() as client:
        with open(file_path, "rb") as f:
            response = await client.post(
                "http://localhost:8000/api/enhance",
                files={"file": f},
                data={
                    "remove_background": True,
                    "auto_enhance": True,
                }
            )
        return response.content
```

### cURL

```bash
# Remove background
curl -X POST "http://localhost:8000/api/remove-background" \
  -F "file=@product.jpg" \
  -o result.png

# Upscale image
curl -X POST "http://localhost:8000/api/upscale" \
  -F "file=@product.jpg" \
  -F "scale=2" \
  -o upscaled.png

# Full enhancement
curl -X POST "http://localhost:8000/api/enhance" \
  -F "file=@product.jpg" \
  -F "remove_background=true" \
  -F "upscale=true" \
  -F "auto_enhance=true" \
  -o enhanced.png
```

### TypeScript/Next.js

See `src/lib/image-ai.ts` for the API client.

## Performance Notes

- **Background removal**: ~2-5 seconds per image on CPU (depending on image size)
- **Upscaling**: ~1-2 seconds for 2x, ~2-4 seconds for 4x
- **Enhancement**: < 1 second per image
- **Memory**: ~500MB-1GB RAM recommended

For faster processing, consider running multiple instances behind a load balancer.

## Troubleshooting

### "No module named rembg"

```bash
pip install rembg
```

### Slow background removal

This is expected on CPU. For production with high volume:
- Use batch processing to queue images
- Run multiple instances
- Consider caching results

### Memory errors with large images

- Reduce image size before processing
- Process fewer images per batch
- Increase container memory limits

## License

Part of the ABOLILA STORE e-commerce platform.
