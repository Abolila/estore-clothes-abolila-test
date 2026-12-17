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
import uuid
from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse
from pydantic import BaseModel, Field

from services import BackgroundRemovalService, UpscalingService, EnhancementService
from services.background_removal import BackgroundType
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


app = FastAPI(
    title="ABOLILA Image AI Service",
    description="AI-powered image processing for e-commerce product photos",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

background_removal = BackgroundRemovalService()
upscaling = UpscalingService()
enhancement = EnhancementService()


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


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint for container orchestration."""
    return HealthResponse(
        status="healthy",
        version="1.0.0",
        services={
            "background_removal": True,
            "upscaling": True,
            "enhancement": True,
        }
    )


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


if __name__ == "__main__":
    import uvicorn
    
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    reload = os.getenv("RELOAD", "false").lower() == "true"
    
    uvicorn.run("main:app", host=host, port=port, reload=reload)
