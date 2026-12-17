"""Image upscaling service with Real-ESRGAN and fallback options."""

import io
from enum import Enum
from typing import Optional

from PIL import Image


class UpscaleMethod(str, Enum):
    REAL_ESRGAN = "real_esrgan"
    LANCZOS = "lanczos"
    BICUBIC = "bicubic"


class UpscalingService:
    """Service for upscaling images using AI or traditional methods."""
    
    def __init__(self):
        self._model = None
        self._model_loaded = False
        self._device = None
    
    def _ensure_model_loaded(self) -> bool:
        """Lazy load the Real-ESRGAN model."""
        if self._model_loaded:
            return self._model is not None
        
        self._model_loaded = True
        
        try:
            import torch
            from torchvision import transforms
            
            self._device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
            
            try:
                from basicsr.archs.rrdbnet_arch import RRDBNet
                from realesrgan import RealESRGANer
                
                model = RRDBNet(
                    num_in_ch=3,
                    num_out_ch=3,
                    num_feat=64,
                    num_block=23,
                    num_grow_ch=32,
                    scale=4,
                )
                
                self._model = RealESRGANer(
                    scale=4,
                    model_path=None,
                    model=model,
                    tile=0,
                    tile_pad=10,
                    pre_pad=0,
                    half=False,
                    device=self._device,
                )
                return True
            except ImportError:
                self._model = None
                return False
                
        except Exception as e:
            print(f"Failed to load upscaling model: {e}")
            self._model = None
            return False
    
    def upscale(
        self,
        image: Image.Image,
        scale: int = 2,
        method: Optional[UpscaleMethod] = None,
        denoise_strength: float = 0.5,
    ) -> Image.Image:
        """
        Upscale an image by the specified factor.
        
        Args:
            image: Input PIL Image
            scale: Upscaling factor (2 or 4)
            method: Specific method to use (auto-selects if None)
            denoise_strength: Denoising strength for AI upscaling (0-1)
        
        Returns:
            Upscaled image
        """
        if scale not in (2, 4):
            raise ValueError("Scale must be 2 or 4")
        
        if method is None:
            has_model = self._ensure_model_loaded()
            method = UpscaleMethod.REAL_ESRGAN if has_model else UpscaleMethod.LANCZOS
        
        if method == UpscaleMethod.REAL_ESRGAN:
            result = self._upscale_real_esrgan(image, scale, denoise_strength)
            if result is None:
                result = self._upscale_pillow(image, scale, UpscaleMethod.LANCZOS)
        else:
            result = self._upscale_pillow(image, scale, method)
        
        return result
    
    def _upscale_real_esrgan(
        self,
        image: Image.Image,
        scale: int,
        denoise_strength: float,
    ) -> Optional[Image.Image]:
        """Upscale using Real-ESRGAN model."""
        if not self._ensure_model_loaded() or self._model is None:
            return None
        
        try:
            import numpy as np
            import torch
            
            if image.mode != "RGB":
                image = image.convert("RGB")
            
            img_array = np.array(image)
            
            output, _ = self._model.enhance(img_array, outscale=scale)
            
            return Image.fromarray(output)
            
        except Exception as e:
            print(f"Real-ESRGAN upscaling failed: {e}")
            return None
    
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
        }
        
        resampling = resampling_map.get(method, Image.Resampling.LANCZOS)
        
        return image.resize(new_size, resampling)
    
    def upscale_for_fashion(
        self,
        image: Image.Image,
        scale: int = 2,
    ) -> Image.Image:
        """
        Optimized upscaling for fashion/product photos.
        Applies additional sharpening for fabric details.
        """
        result = self.upscale(image, scale)
        
        try:
            from PIL import ImageFilter, ImageEnhance
            
            result = result.filter(ImageFilter.UnsharpMask(radius=1, percent=50, threshold=3))
            
            enhancer = ImageEnhance.Contrast(result)
            result = enhancer.enhance(1.05)
            
        except Exception:
            pass
        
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
