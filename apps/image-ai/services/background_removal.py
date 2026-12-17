"""Background removal service using rembg library."""

import io
from enum import Enum
from typing import Optional, Tuple

from PIL import Image


class BackgroundType(str, Enum):
    TRANSPARENT = "transparent"
    WHITE = "white"
    BLACK = "black"
    CUSTOM = "custom"


class BackgroundRemovalService:
    """Service for removing and replacing image backgrounds."""
    
    def __init__(self):
        self._session = None
        self._model_loaded = False
    
    def _ensure_model_loaded(self):
        """Lazy load the rembg model."""
        if not self._model_loaded:
            try:
                from rembg import new_session
                self._session = new_session("u2net_cloth_seg")
            except Exception:
                try:
                    from rembg import new_session
                    self._session = new_session("u2net")
                except Exception:
                    self._session = None
            self._model_loaded = True
    
    def remove_background(
        self,
        image: Image.Image,
        background_type: BackgroundType = BackgroundType.TRANSPARENT,
        custom_color: Optional[Tuple[int, int, int]] = None,
        edge_refinement: bool = True,
        alpha_matting: bool = False,
    ) -> Image.Image:
        """
        Remove background from an image.
        
        Args:
            image: Input PIL Image
            background_type: Type of background to apply
            custom_color: RGB tuple for custom background color
            edge_refinement: Apply edge smoothing
            alpha_matting: Use alpha matting for better edges (slower)
        
        Returns:
            Image with background removed/replaced
        """
        self._ensure_model_loaded()
        
        try:
            from rembg import remove
            
            remove_kwargs = {}
            if self._session:
                remove_kwargs["session"] = self._session
            if alpha_matting:
                remove_kwargs["alpha_matting"] = True
                remove_kwargs["alpha_matting_foreground_threshold"] = 240
                remove_kwargs["alpha_matting_background_threshold"] = 10
            
            result = remove(image, **remove_kwargs)
            
        except ImportError:
            result = self._fallback_remove_background(image)
        
        if edge_refinement:
            result = self._refine_edges(result)
        
        result = self._apply_background(result, background_type, custom_color)
        
        return result
    
    def _fallback_remove_background(self, image: Image.Image) -> Image.Image:
        """Simple fallback using edge detection when rembg is unavailable."""
        import numpy as np
        
        if image.mode != "RGBA":
            image = image.convert("RGBA")
        
        data = np.array(image)
        
        gray = np.mean(data[:, :, :3], axis=2)
        
        threshold = np.percentile(gray, 90)
        mask = gray < threshold
        
        alpha = np.where(mask, 255, 0).astype(np.uint8)
        data[:, :, 3] = alpha
        
        return Image.fromarray(data)
    
    def _refine_edges(self, image: Image.Image) -> Image.Image:
        """Apply edge refinement to smooth jagged edges."""
        if image.mode != "RGBA":
            return image
        
        try:
            from PIL import ImageFilter
            
            r, g, b, a = image.split()
            
            a = a.filter(ImageFilter.GaussianBlur(radius=0.5))
            a = a.point(lambda x: 0 if x < 10 else (255 if x > 245 else x))
            
            return Image.merge("RGBA", (r, g, b, a))
        except Exception:
            return image
    
    def _apply_background(
        self,
        image: Image.Image,
        background_type: BackgroundType,
        custom_color: Optional[Tuple[int, int, int]] = None,
    ) -> Image.Image:
        """Apply the specified background to the image."""
        if background_type == BackgroundType.TRANSPARENT:
            return image
        
        if image.mode != "RGBA":
            image = image.convert("RGBA")
        
        if background_type == BackgroundType.WHITE:
            bg_color = (255, 255, 255)
        elif background_type == BackgroundType.BLACK:
            bg_color = (0, 0, 0)
        elif background_type == BackgroundType.CUSTOM and custom_color:
            bg_color = custom_color
        else:
            bg_color = (255, 255, 255)
        
        background = Image.new("RGBA", image.size, bg_color + (255,))
        background.paste(image, mask=image.split()[3])
        
        return background.convert("RGB")
    
    def process_clothing_item(
        self,
        image: Image.Image,
        output_background: BackgroundType = BackgroundType.WHITE,
    ) -> Image.Image:
        """
        Optimized processing for clothing items.
        Uses clothing-specific model when available.
        """
        return self.remove_background(
            image,
            background_type=output_background,
            edge_refinement=True,
            alpha_matting=True,
        )


background_removal_service = BackgroundRemovalService()
