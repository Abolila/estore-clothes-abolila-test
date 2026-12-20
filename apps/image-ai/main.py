"""
ABOLILA STORE - AI Image Processing Service (CPU-Only)

FastAPI service providing image enhancement capabilities including:
- Background removal (rembg, CPU mode)
- Image upscaling (Pillow LANCZOS)
- Auto enhancement and color correction (Pillow)
- Batch processing

All features work on CPU without GPU requirements.
"""

import asyncio
import os
import secrets
import uuid
from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile, BackgroundTasks, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse
from pydantic import BaseModel, Field

from services import (
    BackgroundRemovalService,
    UpscalingService,
    EnhancementService,
    VariationsService,
    VariationType,
    get_model_registry,
    get_clip_embed_service,
)
from services.background_removal import BackgroundType
from services.local_paths import configure_rembg_home, offline_mode
from services.upscaling import UpscaleMethod
from services.enhancement import EnhancementSettings
from utils import (
    load_image,
    save_image,
    validate_image,
    create_thumbnail,
    compress_image,
    preserve_exif,
    ImageFormat,
    get_image_format,
)


_Production = (
    os.getenv("NODE_ENV", "").strip() == "production"
    or bool(os.getenv("CURSOR_APP_ID", "").strip())
)

_cors_raw = os.getenv("CORS_ORIGINS", "").strip()
_cors_origins = [o.strip() for o in _cors_raw.split(",") if o.strip()]
if not _cors_origins:
    _cors_origins = ["http://127.0.0.1:3000", "http://localhost:3000"]

app = FastAPI(
    title="ABOLILA Image AI Service",
    description="AI-powered image processing for e-commerce product photos",
    version="1.0.0",
    docs_url=None if _Production else "/docs",
    redoc_url=None if _Production else "/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "PUT"],
    allow_headers=["Authorization", "Content-Type", "X-Image-Ai-Api-Key"],
)

_PUBLIC_PATHS = frozenset({"/health"})


def _request_api_key(request: Request) -> str:
    header = request.headers.get("x-image-ai-api-key", "").strip()
    if header:
        return header
    auth = request.headers.get("authorization", "").strip()
    if auth.lower().startswith("bearer "):
        return auth[7:].strip()
    return ""


@app.middleware("http")
async def require_image_ai_api_key(request: Request, call_next):
    path = request.url.path
    if path in _PUBLIC_PATHS or not path.startswith("/api/"):
        return await call_next(request)

    expected = os.getenv("IMAGE_AI_API_KEY", "").strip()
    if not expected:
        return JSONResponse(
            status_code=503,
            content={"detail": "IMAGE_AI_API_KEY is not configured"},
        )

    provided = _request_api_key(request)
    if not provided or not secrets.compare_digest(provided, expected):
        return JSONResponse(status_code=401, content={"detail": "Unauthorized"})

    return await call_next(request)


# Vendored models/ before rembg or registry touch the filesystem.
configure_rembg_home()

model_registry = get_model_registry()
background_removal = BackgroundRemovalService()
upscaling = UpscalingService(registry=model_registry)
enhancement = EnhancementService()
# Variations share the same upscale path so Real-ESRGAN is used when active/present.
variations = VariationsService(upscaling=upscaling)
clip_embed = get_clip_embed_service()


variation_sessions: Dict[str, Dict] = {}


class JobStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class JobResult(BaseModel):
    filename: str
    status: str
    output_url: Optional[str] = None
    error: Optional[str] = None


class BatchJob(BaseModel):
    job_id: str
    status: JobStatus
    created_at: datetime
    total_files: int
    processed_files: int
    results: List[JobResult] = []


batch_jobs: Dict[str, BatchJob] = {}
batch_results: Dict[str, Dict[str, bytes]] = {}


class EnhanceOptions(BaseModel):
    remove_background: bool = False
    background_type: str = "transparent"
    custom_background_color: Optional[str] = None
    upscale: bool = False
    upscale_factor: int = 2
    auto_enhance: bool = True
    output_format: str = "png"
    quality: int = 95
    preserve_exif: bool = False
    generate_thumbnail: bool = False
    thumbnail_size: int = 256


class HealthResponse(BaseModel):
    status: str
    version: str
    services: Dict[str, bool]
    active_models: Dict[str, str]
    offline: bool = True
    local_weights: Dict[str, object] = {}


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint for container orchestration."""
    offline = offline_mode()
    weights = model_registry.offline_status()
    rembg_ready = bool(weights.get("u2net_present"))
    # Degraded (not unhealthy) when offline and u2net missing — Pillow paths still work.
    status = "healthy"
    if offline and not rembg_ready:
        status = "degraded"

    return HealthResponse(
        status=status,
        version="1.1.0",
        services={
            "background_removal": rembg_ready or not offline,
            "upscaling": True,
            "enhancement": True,
            "variations": True,
            "model_registry": True,
            "visual_search": bool(weights.get("clip_present")),
        },
        active_models=dict(model_registry.active),
        offline=offline,
        local_weights=weights,
    )


class ModelListResponse(BaseModel):
    version: int
    active: Dict[str, str]
    models: List[Dict]


class ActivateModelRequest(BaseModel):
    capability: str = Field(..., description="upscale or background")
    model_id: str


class ActivateModelResponse(BaseModel):
    success: bool
    capability: str
    model_id: str
    active: Dict[str, str]


class ReloadModelsResponse(BaseModel):
    success: bool
    version: int
    active: Dict[str, str]
    reloaded_at: str


@app.get("/api/models", response_model=ModelListResponse)
async def list_models():
    """
    List catalogued models for أبوليلى image AI.

    ONNX / rembg weights under `apps/image-ai/models/` show `file_present: true`
    when present locally. Inference never downloads missing files when
    IMAGE_AI_OFFLINE=1 (default).
    """
    return ModelListResponse(
        version=model_registry.version,
        active=dict(model_registry.active),
        models=model_registry.list_models(),
    )


@app.post("/api/models/activate", response_model=ActivateModelResponse)
async def activate_model(body: ActivateModelRequest):
    """Set the active model for a capability (persisted in models.local.yaml)."""
    try:
        result = model_registry.activate(body.capability, body.model_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return ActivateModelResponse(
        success=True,
        capability=result["capability"],
        model_id=result["active"],
        active=dict(model_registry.active),
    )


@app.post("/api/models/reload", response_model=ReloadModelsResponse)
async def reload_models():
    """
    Re-read models.yaml (and models.local.yaml) without redeploying code.

    Use after editing the catalog or placing new ONNX drop-in files.
    """
    try:
        meta = model_registry.reload()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return ReloadModelsResponse(
        success=True,
        version=meta["version"],
        active=meta["active"],
        reloaded_at=datetime.utcnow().isoformat() + "Z",
    )


class EmbedResponse(BaseModel):
    model_id: str
    dim: int
    embedding: List[float]
    offline: bool = True


@app.post("/api/embed", response_model=EmbedResponse)
async def embed_image(file: UploadFile = File(...)):
    """
    Compute a local CLIP image embedding for photo similarity search.

    Uses vendored `clip-vit-b32-vision.onnx` only. Never downloads weights
    when IMAGE_AI_OFFLINE=1 (default).
    """
    data = await file.read()
    is_valid, message = validate_image(data, file.filename)
    if not is_valid:
        raise HTTPException(status_code=400, detail=message)
    if not clip_embed.ready:
        raise HTTPException(
            status_code=503,
            detail="CLIP weights missing. Run: pnpm image-ai:models (setup only).",
        )
    try:
        image = load_image(data)
        vector = clip_embed.embed_image(image)
        return EmbedResponse(
            model_id="clip-vit-b32-vision",
            dim=len(vector),
            embedding=vector,
            offline=offline_mode(),
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Embedding error: {str(e)}")


@app.post("/api/enhance")
async def enhance_image(
    file: UploadFile = File(...),
    remove_background: bool = Form(False),
    background_type: str = Form("transparent"),
    custom_color: Optional[str] = Form(None),
    upscale: bool = Form(False),
    upscale_factor: int = Form(2),
    auto_enhance: bool = Form(True),
    output_format: str = Form("png"),
    quality: int = Form(95),
    preserve_exif_data: bool = Form(False),
    generate_thumbnail: bool = Form(False),
    thumbnail_size: int = Form(256),
):
    """
    Enhance an image with multiple operations.
    
    - **file**: Image file (JPEG, PNG, or WebP)
    - **remove_background**: Remove the background
    - **background_type**: transparent, white, black, or custom
    - **custom_color**: Hex color for custom background (e.g., "#FF0000")
    - **upscale**: Upscale the image
    - **upscale_factor**: 2 or 4
    - **auto_enhance**: Apply automatic color/brightness enhancement
    - **output_format**: jpeg, png, or webp
    - **quality**: Output quality (1-100)
    - **preserve_exif_data**: Keep original EXIF metadata
    - **generate_thumbnail**: Also generate a thumbnail
    - **thumbnail_size**: Thumbnail max dimension
    """
    data = await file.read()
    
    is_valid, message = validate_image(data, file.filename)
    if not is_valid:
        raise HTTPException(status_code=400, detail=message)
    
    try:
        image = load_image(data)
        original_image = image.copy() if preserve_exif_data else None
        
        if remove_background:
            bg_type = BackgroundType(background_type)
            custom_rgb = None
            if bg_type == BackgroundType.CUSTOM and custom_color:
                custom_color = custom_color.lstrip("#")
                custom_rgb = tuple(int(custom_color[i:i+2], 16) for i in (0, 2, 4))
            
            image = background_removal.remove_background(
                image,
                background_type=bg_type,
                custom_color=custom_rgb,
            )
        
        if upscale:
            if upscale_factor not in (2, 4):
                raise HTTPException(status_code=400, detail="Upscale factor must be 2 or 4")
            image = upscaling.upscale(image, scale=upscale_factor)
        
        if auto_enhance:
            image = enhancement.auto_enhance(image)
        
        if preserve_exif_data and original_image:
            image = preserve_exif(original_image, image)
        
        output_fmt = ImageFormat(output_format.lower())
        result_data = save_image(image, format=output_fmt, quality=quality)
        
        response_data = {
            "image": result_data,
            "content_type": f"image/{output_fmt.value}",
        }
        
        if generate_thumbnail:
            thumb = create_thumbnail(image, (thumbnail_size, thumbnail_size))
            thumb_data = save_image(thumb, format=output_fmt, quality=85)
            response_data["thumbnail"] = thumb_data
        
        media_type = f"image/{output_fmt.value}"
        filename = f"enhanced.{output_fmt.value}"
        
        return Response(
            content=result_data,
            media_type=media_type,
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "X-Image-Width": str(image.width),
                "X-Image-Height": str(image.height),
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@app.post("/api/remove-background")
async def remove_background_endpoint(
    file: UploadFile = File(...),
    background_type: str = Form("transparent"),
    custom_color: Optional[str] = Form(None),
    edge_refinement: bool = Form(True),
    alpha_matting: bool = Form(False),
    output_format: str = Form("png"),
):
    """
    Remove background from an image.
    
    - **file**: Image file (JPEG, PNG, or WebP)
    - **background_type**: transparent, white, black, or custom
    - **custom_color**: Hex color for custom background (e.g., "#FF0000")
    - **edge_refinement**: Smooth edges for cleaner results
    - **alpha_matting**: Better edge detection (slower)
    - **output_format**: Output format (png recommended for transparency)
    """
    data = await file.read()
    
    is_valid, message = validate_image(data, file.filename)
    if not is_valid:
        raise HTTPException(status_code=400, detail=message)
    
    try:
        image = load_image(data)
        
        bg_type = BackgroundType(background_type)
        custom_rgb = None
        if bg_type == BackgroundType.CUSTOM and custom_color:
            custom_color = custom_color.lstrip("#")
            custom_rgb = tuple(int(custom_color[i:i+2], 16) for i in (0, 2, 4))
        
        result = background_removal.remove_background(
            image,
            background_type=bg_type,
            custom_color=custom_rgb,
            edge_refinement=edge_refinement,
            alpha_matting=alpha_matting,
        )
        
        output_fmt = ImageFormat(output_format.lower())
        result_data = save_image(result, format=output_fmt)
        
        return Response(
            content=result_data,
            media_type=f"image/{output_fmt.value}",
            headers={
                "Content-Disposition": f'attachment; filename="no_background.{output_fmt.value}"',
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@app.post("/api/upscale")
async def upscale_endpoint(
    file: UploadFile = File(...),
    scale: int = Form(2),
    method: Optional[str] = Form(None),
    output_format: str = Form("png"),
    quality: int = Form(95),
):
    """
    Upscale an image using Pillow (CPU-friendly).
    
    - **file**: Image file (JPEG, PNG, or WebP)
    - **scale**: Upscaling factor (2 or 4)
    - **method**: lanczos, bicubic, or bilinear (defaults to lanczos)
    - **output_format**: jpeg, png, or webp
    - **quality**: Output quality (1-100)
    """
    data = await file.read()
    
    is_valid, message = validate_image(data, file.filename)
    if not is_valid:
        raise HTTPException(status_code=400, detail=message)
    
    if scale not in (2, 4):
        raise HTTPException(status_code=400, detail="Scale must be 2 or 4")
    
    try:
        image = load_image(data)
        
        upscale_method = None
        if method:
            upscale_method = UpscaleMethod(method)
        
        result = upscaling.upscale(image, scale=scale, method=upscale_method)
        
        output_fmt = ImageFormat(output_format.lower())
        result_data = save_image(result, format=output_fmt, quality=quality)
        
        return Response(
            content=result_data,
            media_type=f"image/{output_fmt.value}",
            headers={
                "Content-Disposition": f'attachment; filename="upscaled_{scale}x.{output_fmt.value}"',
                "X-Original-Width": str(image.width),
                "X-Original-Height": str(image.height),
                "X-Upscaled-Width": str(result.width),
                "X-Upscaled-Height": str(result.height),
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@app.post("/api/auto-enhance")
async def auto_enhance_endpoint(
    file: UploadFile = File(...),
    output_format: str = Form("jpeg"),
    quality: int = Form(95),
    fashion_mode: bool = Form(False),
):
    """
    Automatically enhance an image.
    
    - **file**: Image file (JPEG, PNG, or WebP)
    - **output_format**: jpeg, png, or webp
    - **quality**: Output quality (1-100)
    - **fashion_mode**: Optimized settings for fashion/product photos
    """
    data = await file.read()
    
    is_valid, message = validate_image(data, file.filename)
    if not is_valid:
        raise HTTPException(status_code=400, detail=message)
    
    try:
        image = load_image(data)
        
        if fashion_mode:
            result = enhancement.enhance_for_fashion(image)
        else:
            result = enhancement.auto_enhance(image)
        
        output_fmt = ImageFormat(output_format.lower())
        result_data = save_image(result, format=output_fmt, quality=quality)
        
        return Response(
            content=result_data,
            media_type=f"image/{output_fmt.value}",
            headers={
                "Content-Disposition": f'attachment; filename="enhanced.{output_fmt.value}"',
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


async def process_batch_job(job_id: str, files_data: List[tuple], options: EnhanceOptions):
    """Process a batch of images in the background."""
    job = batch_jobs[job_id]
    job.status = JobStatus.PROCESSING
    batch_results[job_id] = {}
    
    for filename, data in files_data:
        try:
            is_valid, message = validate_image(data, filename)
            if not is_valid:
                job.results.append(JobResult(
                    filename=filename,
                    status="failed",
                    error=message,
                ))
                continue
            
            image = load_image(data)
            
            if options.remove_background:
                bg_type = BackgroundType(options.background_type)
                custom_rgb = None
                if bg_type == BackgroundType.CUSTOM and options.custom_background_color:
                    color = options.custom_background_color.lstrip("#")
                    custom_rgb = tuple(int(color[i:i+2], 16) for i in (0, 2, 4))
                
                image = background_removal.remove_background(
                    image,
                    background_type=bg_type,
                    custom_color=custom_rgb,
                )
            
            if options.upscale:
                image = upscaling.upscale(image, scale=options.upscale_factor)
            
            if options.auto_enhance:
                image = enhancement.auto_enhance(image)
            
            output_fmt = ImageFormat(options.output_format.lower())
            result_data = save_image(image, format=output_fmt, quality=options.quality)
            
            output_filename = f"{filename.rsplit('.', 1)[0]}_processed.{output_fmt.value}"
            batch_results[job_id][output_filename] = result_data
            
            job.results.append(JobResult(
                filename=filename,
                status="completed",
                output_url=f"/api/job/{job_id}/result/{output_filename}",
            ))
            
        except Exception as e:
            job.results.append(JobResult(
                filename=filename,
                status="failed",
                error=str(e),
            ))
        
        job.processed_files += 1
    
    job.status = JobStatus.COMPLETED


@app.post("/api/batch")
async def batch_process(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    remove_background: bool = Form(False),
    background_type: str = Form("transparent"),
    custom_color: Optional[str] = Form(None),
    upscale: bool = Form(False),
    upscale_factor: int = Form(2),
    auto_enhance: bool = Form(True),
    output_format: str = Form("png"),
    quality: int = Form(95),
):
    """
    Process multiple images asynchronously.
    
    Returns a job ID to check status and download results.
    """
    if len(files) > 20:
        raise HTTPException(status_code=400, detail="Maximum 20 files per batch")
    
    job_id = str(uuid.uuid4())
    
    files_data = []
    for file in files:
        data = await file.read()
        files_data.append((file.filename, data))
    
    options = EnhanceOptions(
        remove_background=remove_background,
        background_type=background_type,
        custom_background_color=custom_color,
        upscale=upscale,
        upscale_factor=upscale_factor,
        auto_enhance=auto_enhance,
        output_format=output_format,
        quality=quality,
    )
    
    job = BatchJob(
        job_id=job_id,
        status=JobStatus.PENDING,
        created_at=datetime.utcnow(),
        total_files=len(files),
        processed_files=0,
        results=[],
    )
    batch_jobs[job_id] = job
    
    background_tasks.add_task(process_batch_job, job_id, files_data, options)
    
    return {"job_id": job_id, "status": "pending", "total_files": len(files)}


@app.get("/api/job/{job_id}")
async def get_job_status(job_id: str):
    """Get the status of a batch processing job."""
    if job_id not in batch_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = batch_jobs[job_id]
    return {
        "job_id": job.job_id,
        "status": job.status,
        "created_at": job.created_at.isoformat(),
        "total_files": job.total_files,
        "processed_files": job.processed_files,
        "results": [r.dict() for r in job.results],
    }


@app.get("/api/job/{job_id}/result/{filename}")
async def get_job_result(job_id: str, filename: str):
    """Download a processed image from a batch job."""
    if job_id not in batch_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job_id not in batch_results or filename not in batch_results[job_id]:
        raise HTTPException(status_code=404, detail="Result not found")
    
    data = batch_results[job_id][filename]
    ext = filename.rsplit(".", 1)[-1].lower()
    media_type = f"image/{ext}"
    
    return Response(
        content=data,
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        }
    )


@app.post("/api/thumbnail")
async def generate_thumbnail(
    file: UploadFile = File(...),
    max_width: int = Form(256),
    max_height: int = Form(256),
    output_format: str = Form("jpeg"),
    quality: int = Form(85),
):
    """
    Generate a thumbnail from an image.
    
    - **file**: Image file (JPEG, PNG, or WebP)
    - **max_width**: Maximum thumbnail width
    - **max_height**: Maximum thumbnail height
    - **output_format**: jpeg, png, or webp
    - **quality**: Output quality (1-100)
    """
    data = await file.read()
    
    is_valid, message = validate_image(data, file.filename)
    if not is_valid:
        raise HTTPException(status_code=400, detail=message)
    
    try:
        image = load_image(data)
        
        thumbnail = create_thumbnail(image, (max_width, max_height))
        
        output_fmt = ImageFormat(output_format.lower())
        result_data = save_image(thumbnail, format=output_fmt, quality=quality)
        
        return Response(
            content=result_data,
            media_type=f"image/{output_fmt.value}",
            headers={
                "Content-Disposition": f'attachment; filename="thumbnail.{output_fmt.value}"',
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@app.post("/api/compress")
async def compress_image_endpoint(
    file: UploadFile = File(...),
    target_size_kb: int = Form(500),
    min_quality: int = Form(20),
):
    """
    Compress an image to a target file size.
    
    - **file**: Image file (JPEG, PNG, or WebP)
    - **target_size_kb**: Target file size in kilobytes
    - **min_quality**: Minimum acceptable quality (1-100)
    """
    data = await file.read()
    
    is_valid, message = validate_image(data, file.filename)
    if not is_valid:
        raise HTTPException(status_code=400, detail=message)
    
    try:
        image = load_image(data)
        
        if image.mode in ("RGBA", "LA", "P"):
            image = image.convert("RGB")
        
        result_data, quality_used = compress_image(
            image,
            target_size_kb=target_size_kb,
            min_quality=min_quality,
        )
        
        return Response(
            content=result_data,
            media_type="image/jpeg",
            headers={
                "Content-Disposition": 'attachment; filename="compressed.jpg"',
                "X-Quality-Used": str(quality_used),
                "X-Final-Size-KB": str(len(result_data) // 1024),
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


class VariationItem(BaseModel):
    id: str
    type: str
    description: str
    url: str
    preview_url: str


class VariationsResponse(BaseModel):
    session_id: str
    original_url: str
    variations: List[VariationItem]


@app.post("/api/variations", response_model=VariationsResponse)
async def generate_variations(
    file: UploadFile = File(...),
    output_format: str = Form("jpeg"),
    quality: int = Form(90),
):
    """
    Generate 5 AI variations of a product image.
    
    - **file**: Product image (JPEG, PNG, or WebP)
    - **output_format**: Output format for variations
    - **quality**: Output quality (1-100)
    
    Returns:
    - **session_id**: ID to use when selecting a variation
    - **original_url**: URL to fetch the original image
    - **variations**: List of 5 variation options
    
    Variation types:
    1. **clean_bg** - Clean white background
    2. **enhanced** - Enhanced colors and sharpening
    3. **studio** - Professional studio with soft shadow
    4. **lifestyle** - Lifestyle context with gradient background
    5. **high_contrast** - High contrast for social media
    """
    data = await file.read()
    
    is_valid, message = validate_image(data, file.filename)
    if not is_valid:
        raise HTTPException(status_code=400, detail=message)
    
    try:
        image = load_image(data)
        
        generated_variations = variations.generate_variations(image)
        
        session_id = str(uuid.uuid4())
        
        output_fmt = ImageFormat(output_format.lower())
        
        session_data = {
            "original": data,
            "original_filename": file.filename,
            "variations": {},
            "created_at": datetime.utcnow(),
        }
        
        variation_items = []
        for var in generated_variations:
            var_data = save_image(var.image, format=output_fmt, quality=quality)
            
            preview_image = create_thumbnail(var.image, (300, 300))
            preview_data = save_image(preview_image, format=ImageFormat.JPEG, quality=80)
            
            session_data["variations"][var.id] = {
                "type": var.type.value,
                "data": var_data,
                "preview": preview_data,
                "description": var.description,
            }
            
            variation_items.append(VariationItem(
                id=var.id,
                type=var.type.value,
                description=var.description,
                url=f"/api/variations/{session_id}/{var.id}",
                preview_url=f"/api/variations/{session_id}/{var.id}/preview",
            ))
        
        variation_sessions[session_id] = session_data
        
        return VariationsResponse(
            session_id=session_id,
            original_url=f"/api/variations/{session_id}/original",
            variations=variation_items,
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@app.get("/api/variations/{session_id}/original")
async def get_original_image(session_id: str):
    """Get the original image from a variations session."""
    if session_id not in variation_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session = variation_sessions[session_id]
    data = session["original"]
    filename = session["original_filename"]
    
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "jpeg"
    
    return Response(
        content=data,
        media_type=f"image/{ext}",
        headers={"Content-Disposition": f'inline; filename="original.{ext}"'}
    )


@app.get("/api/variations/{session_id}/{variation_id}")
async def get_variation_image(session_id: str, variation_id: str):
    """Get a specific variation image."""
    if session_id not in variation_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session = variation_sessions[session_id]
    
    if variation_id not in session["variations"]:
        raise HTTPException(status_code=404, detail="Variation not found")
    
    var_data = session["variations"][variation_id]
    var_type = var_data["type"]
    
    return Response(
        content=var_data["data"],
        media_type="image/jpeg",
        headers={"Content-Disposition": f'inline; filename="{var_type}.jpg"'}
    )


@app.get("/api/variations/{session_id}/{variation_id}/preview")
async def get_variation_preview(session_id: str, variation_id: str):
    """Get a thumbnail preview of a variation."""
    if session_id not in variation_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session = variation_sessions[session_id]
    
    if variation_id not in session["variations"]:
        raise HTTPException(status_code=404, detail="Variation not found")
    
    var_data = session["variations"][variation_id]
    
    return Response(
        content=var_data["preview"],
        media_type="image/jpeg",
        headers={"Content-Disposition": 'inline; filename="preview.jpg"'}
    )


class SelectVariationRequest(BaseModel):
    session_id: str
    variation_id: str


class SelectVariationResponse(BaseModel):
    success: bool
    selected_type: str
    image_url: str
    message: str


@app.post("/api/select-variation", response_model=SelectVariationResponse)
async def select_variation(request: SelectVariationRequest):
    """
    Select a variation as the final product image.
    
    - **session_id**: Session ID from generate_variations
    - **variation_id**: ID of the selected variation
    
    Returns the selected image and cleans up other variations.
    """
    if request.session_id not in variation_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session = variation_sessions[request.session_id]
    
    if request.variation_id not in session["variations"]:
        raise HTTPException(status_code=404, detail="Variation not found")
    
    selected = session["variations"][request.variation_id]
    selected_type = selected["type"]
    
    final_url = f"/api/variations/{request.session_id}/{request.variation_id}/final"
    
    session["selected"] = request.variation_id
    
    for var_id in list(session["variations"].keys()):
        if var_id != request.variation_id:
            del session["variations"][var_id]
    
    return SelectVariationResponse(
        success=True,
        selected_type=selected_type,
        image_url=final_url,
        message=f"Selected '{selected_type}' variation as the final image",
    )


@app.get("/api/variations/{session_id}/{variation_id}/final")
async def get_final_image(session_id: str, variation_id: str):
    """Download the selected final variation image."""
    if session_id not in variation_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session = variation_sessions[session_id]
    
    if variation_id not in session["variations"]:
        raise HTTPException(status_code=404, detail="Variation not found or not selected")
    
    var_data = session["variations"][variation_id]
    var_type = var_data["type"]
    
    return Response(
        content=var_data["data"],
        media_type="image/jpeg",
        headers={
            "Content-Disposition": f'attachment; filename="product_{var_type}.jpg"',
        }
    )


@app.delete("/api/variations/{session_id}")
async def cleanup_session(session_id: str):
    """Clean up a variations session and free memory."""
    if session_id not in variation_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    del variation_sessions[session_id]
    
    return {"success": True, "message": "Session cleaned up"}


if __name__ == "__main__":
    import uvicorn
    
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    reload = os.getenv("RELOAD", "false").lower() == "true"
    
    uvicorn.run("main:app", host=host, port=port, reload=reload)
