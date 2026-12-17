"""Image utility functions for loading, saving, and manipulating images."""

import io
from enum import Enum
from typing import Optional, Tuple

from PIL import Image, ExifTags


class ImageFormat(str, Enum):
    JPEG = "jpeg"
    PNG = "png"
    WEBP = "webp"


SUPPORTED_FORMATS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_SIZE = 50 * 1024 * 1024  # 50MB


def validate_image(data: bytes, filename: str) -> Tuple[bool, str]:
    """Validate image data and format."""
    ext = filename.lower().split(".")[-1] if "." in filename else ""
    if f".{ext}" not in SUPPORTED_FORMATS:
        return False, f"Unsupported format: {ext}. Supported: JPEG, PNG, WebP"
    
    if len(data) > MAX_IMAGE_SIZE:
        return False, f"Image too large. Maximum size: {MAX_IMAGE_SIZE // (1024*1024)}MB"
    
    try:
        img = Image.open(io.BytesIO(data))
        img.verify()
        return True, "Valid image"
    except Exception as e:
        return False, f"Invalid image data: {str(e)}"


def load_image(data: bytes) -> Image.Image:
    """Load an image from bytes."""
    return Image.open(io.BytesIO(data))


def save_image(
    image: Image.Image,
    format: ImageFormat = ImageFormat.PNG,
    quality: int = 95,
    optimize: bool = True,
) -> bytes:
    """Save an image to bytes in the specified format."""
    buffer = io.BytesIO()
    
    save_kwargs = {"optimize": optimize}
    
    if format == ImageFormat.JPEG:
        if image.mode in ("RGBA", "LA", "P"):
            image = image.convert("RGB")
        save_kwargs["quality"] = quality
        save_kwargs["progressive"] = True
    elif format == ImageFormat.PNG:
        save_kwargs["compress_level"] = 6
    elif format == ImageFormat.WEBP:
        save_kwargs["quality"] = quality
        save_kwargs["method"] = 4
    
    image.save(buffer, format=format.value.upper(), **save_kwargs)
    return buffer.getvalue()


def get_image_format(filename: str) -> ImageFormat:
    """Determine image format from filename."""
    ext = filename.lower().split(".")[-1]
    format_map = {
        "jpg": ImageFormat.JPEG,
        "jpeg": ImageFormat.JPEG,
        "png": ImageFormat.PNG,
        "webp": ImageFormat.WEBP,
    }
    return format_map.get(ext, ImageFormat.PNG)


def create_thumbnail(
    image: Image.Image,
    max_size: Tuple[int, int] = (256, 256),
    preserve_aspect: bool = True,
) -> Image.Image:
    """Create a thumbnail of the image."""
    thumbnail = image.copy()
    if preserve_aspect:
        thumbnail.thumbnail(max_size, Image.Resampling.LANCZOS)
    else:
        thumbnail = thumbnail.resize(max_size, Image.Resampling.LANCZOS)
    return thumbnail


def compress_image(
    image: Image.Image,
    target_size_kb: int = 500,
    min_quality: int = 20,
) -> Tuple[bytes, int]:
    """Compress image to target size, returns (data, quality_used)."""
    quality = 95
    result = save_image(image, ImageFormat.JPEG, quality)
    
    while len(result) > target_size_kb * 1024 and quality > min_quality:
        quality -= 5
        result = save_image(image, ImageFormat.JPEG, quality)
    
    return result, quality


def preserve_exif(source: Image.Image, target: Image.Image) -> Image.Image:
    """Copy EXIF data from source to target image."""
    try:
        exif = source.info.get("exif")
        if exif:
            target.info["exif"] = exif
    except Exception:
        pass
    return target


def get_image_info(image: Image.Image) -> dict:
    """Get image metadata and information."""
    info = {
        "width": image.width,
        "height": image.height,
        "mode": image.mode,
        "format": image.format,
    }
    
    try:
        exif_data = image._getexif()
        if exif_data:
            exif_info = {}
            for tag_id, value in exif_data.items():
                tag = ExifTags.TAGS.get(tag_id, tag_id)
                if isinstance(value, bytes):
                    continue
                exif_info[tag] = str(value)[:100]
            info["exif"] = exif_info
    except Exception:
        pass
    
    return info
