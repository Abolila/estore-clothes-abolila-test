"""Image upscaling service using Pillow (CPU-friendly, no GPU required)."""

from enum import Enum
from typing import Optional

from PIL import Image, ImageFilter, ImageEnhance


class UpscaleMethod(str, Enum):
    LANCZOS = "lanczos"
    BICUBIC = "bicubic"
    BILINEAR = "bilinear"


class UpscalingService:
    """Service for upscaling images using Pillow resampling methods (CPU only)."""
    
    def upscale(
        self,
        image: Image.Image,
        scale: int = 2,
        method: Optional[UpscaleMethod] = None,
        sharpen: bool = True,
    ) -> Image.Image:
        """
        Upscale an image by the specified factor using Pillow.
        
        Args:
            image: Input PIL Image
            scale: Upscaling factor (2 or 4)
            method: Resampling method (defaults to LANCZOS for best quality)
            sharpen: Apply sharpening after upscaling for better detail
        
        Returns:
            Upscaled image
        """
        if scale not in (2, 4):
            raise ValueError("Scale must be 2 or 4")
        
        if method is None:
            method = UpscaleMethod.LANCZOS
        
        result = self._upscale_pillow(image, scale, method)
        
        if sharpen:
            result = self._post_process(result)
        
        return result
    
    def _upscale_pillow(
        self,
        image: Image.Image,
        scale: int,
        method: UpscaleMethod,
    ) -> Image.Image:
        """Upscale using Pillow's resampling methods."""
        new_size = (image.width * scale, image.height * scale)
        
        resampling_map = {
            UpscaleMethod.LANCZOS: Image.Resampling.LANCZOS,
            UpscaleMethod.BICUBIC: Image.Resampling.BICUBIC,
            UpscaleMethod.BILINEAR: Image.Resampling.BILINEAR,
        }
        
        resampling = resampling_map.get(method, Image.Resampling.LANCZOS)
        
        return image.resize(new_size, resampling)
    
    def _post_process(self, image: Image.Image) -> Image.Image:
        """Apply post-processing to improve upscaled image quality."""
        result = image.filter(
            ImageFilter.UnsharpMask(radius=1.0, percent=50, threshold=3)
        )
        
        enhancer = ImageEnhance.Contrast(result)
        result = enhancer.enhance(1.02)
        
        return result
    
    def upscale_for_fashion(
        self,
        image: Image.Image,
        scale: int = 2,
    ) -> Image.Image:
        """
        Optimized upscaling for fashion/product photos.
        Uses LANCZOS with enhanced sharpening for fabric details.
        """
        result = self.upscale(image, scale, UpscaleMethod.LANCZOS, sharpen=False)
        
        result = result.filter(
            ImageFilter.UnsharpMask(radius=1.5, percent=80, threshold=2)
        )
        
        enhancer = ImageEnhance.Contrast(result)
        result = enhancer.enhance(1.05)
        
        return result
    
    def get_recommended_scale(self, image: Image.Image, target_min_dimension: int = 1024) -> int:
        """Get recommended scale factor based on image size."""
        min_dim = min(image.width, image.height)
        
        if min_dim >= target_min_dimension:
            return 1
        elif min_dim * 2 >= target_min_dimension:
            return 2
        else:
            return 4


upscaling_service = UpscalingService()
