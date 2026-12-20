# ABOLILA Image AI Service - CPU-Only, local weights baked in at build time

# Stage 1: Build dependencies
FROM python:3.11-slim as builder

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --user -r requirements.txt

# Stage 2: Fetch required model weights (setup-time network only)
FROM python:3.11-slim as models

WORKDIR /models
COPY models/manifest.json /models/manifest.json
COPY scripts/update_models.py /tmp/update_models.py
# Fake layout so update_models.py ROOT/models resolves correctly.
# Download ALL free registered weights (u2net + CLIP + Real-ESRGAN) at build time.
RUN mkdir -p /tmp/image-ai/models /tmp/image-ai/scripts \
    && cp /models/manifest.json /tmp/image-ai/models/manifest.json \
    && cp /tmp/update_models.py /tmp/image-ai/scripts/update_models.py \
    && python /tmp/image-ai/scripts/update_models.py --all \
    && python /tmp/image-ai/scripts/update_models.py --verify --all

# Stage 3: Production image (CPU only, offline inference)
FROM python:3.11-slim as production

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender1 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /root/.local /root/.local
ENV PATH=/root/.local/bin:$PATH

COPY . .
# Bake every ONNX downloaded in the models stage (gitignored locally).
COPY --from=models /tmp/image-ai/models/*.onnx /app/models/

RUN useradd --create-home appuser && chown -R appuser:appuser /app
USER appuser

ENV HOST=0.0.0.0
ENV PORT=8000
ENV PYTHONUNBUFFERED=1
# Never fetch weights during request handling
ENV IMAGE_AI_OFFLINE=1
ENV U2NET_HOME=/app/models
ENV REMBG_HOME=/app/models
ENV IMAGE_AI_MODELS_DIR=/app/models

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD python -c "import httpx; r=httpx.get('http://localhost:8000/health'); r.raise_for_status()" || exit 1

CMD ["python", "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
