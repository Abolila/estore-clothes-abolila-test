# ABOLILA Image AI Service

AI-powered image processing service for e-commerce product photos. Built with FastAPI, providing background removal, image upscaling, and automatic enhancement capabilities.

## Features

- **Background Removal**: Remove backgrounds from product photos using AI (rembg)
- **Image Upscaling**: Enhance image resolution with AI (Real-ESRGAN) or traditional methods
- **Auto Enhancement**: Automatic color correction, brightness, contrast, and sharpening
- **Batch Processing**: Process multiple images asynchronously
- **Multiple Formats**: Support for JPEG, PNG, and WebP
- **Fashion Optimized**: Special processing modes for clothing and product photography

## Quick Start

### Prerequisites

- Python 3.11+
- pip or conda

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

Returns service health status.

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

Remove background from an image.

**Parameters:**
- `file`: Image file
- `background_type`: transparent | white | black | custom
- `edge_refinement`: boolean (default: true)
- `alpha_matting`: boolean (slower but better edges)

### Upscale Image

```
POST /api/upscale
```

Upscale an image by 2x or 4x.

**Parameters:**
- `file`: Image file
- `scale`: 2 | 4
- `method`: real_esrgan | lanczos | bicubic (auto if not specified)

### Auto Enhance

```
POST /api/auto-enhance
```

Automatically enhance image quality.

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

### Build and Run (CPU)

```bash
# Build
docker build -t abolila-image-ai .

# Run
docker run -p 8000:8000 abolila-image-ai
```

### Build and Run (GPU)

```bash
# Build GPU image
docker build --target gpu -t abolila-image-ai:gpu .

# Run with GPU
docker run --gpus all -p 8000:8000 abolila-image-ai:gpu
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
| `CORS_ORIGINS` | Allowed CORS origins (comma-separated) | `*` |

## GPU Setup

### NVIDIA GPU (Recommended)

1. Install NVIDIA drivers and CUDA toolkit

2. Install PyTorch with CUDA:

```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
```

3. Verify GPU detection:

```python
import torch
print(torch.cuda.is_available())  # Should print True
print(torch.cuda.get_device_name(0))  # Shows GPU name
```

### Apple Silicon (M1/M2/M3)

```bash
pip install torch torchvision
```

PyTorch automatically uses Metal Performance Shaders (MPS) for acceleration.

## Platform-Specific Instructions

### Windows

1. Install Python 3.11 from python.org
2. Install Visual Studio Build Tools if needed
3. Run in PowerShell:

```powershell
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

### macOS

```bash
# Install Python via Homebrew
brew install python@3.11

# Create environment and install
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

### Linux

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install python3.11 python3.11-venv python3.11-dev

# Create environment and install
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

### JavaScript/TypeScript

See `src/lib/image-ai.ts` for the Next.js API client.

## Performance Tips

1. **GPU Acceleration**: Use NVIDIA GPU for 10-50x faster processing
2. **Batch Processing**: Use `/api/batch` for multiple images
3. **Format Selection**: Use WebP for smaller file sizes
4. **Resolution**: Upscale small images before enhancement for better results

## Troubleshooting

### "No module named rembg"

```bash
pip install rembg[gpu]  # With GPU support
# or
pip install rembg       # CPU only
```

### Slow processing without GPU

The AI models fall back to CPU when no GPU is available. Consider:
- Using the `lanczos` method for upscaling
- Reducing image size before processing
- Using batch processing for multiple images

### Memory errors

For large images or batch processing:
- Reduce `upscale_factor` to 2 instead of 4
- Process fewer images per batch
- Increase Docker container memory limits

## License

Part of the ABOLILA STORE e-commerce platform.
