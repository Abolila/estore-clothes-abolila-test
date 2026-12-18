"""Image variations service for generating multiple product photo options."""

import io
import uuid
from dataclasses import dataclass
from enum import Enum
from typing import Dict, List, Optional, Tuple
from concurrent.futures import ThreadPoolExecutor

from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageOps


class VariationType(str, Enum):
    CLEAN_BG = "clean_bg"
    ENHANCED = "enhanced"
    STUDIO = "studio"
    LIFESTYLE = "lifestyle"
    HIGH_CONTRAST = "high_contrast"


@dataclass
class Variation:
    id: str
    type: VariationType
    image: Image.Image
    description: str


class VariationsService:
    """Service for generating multiple image variations for product photos."""

    def __init__(self, upscaling=None):
        self._bg_service = None
        self._enhancement_service = None
        self._upscaling = upscaling

    def _get_bg_service(self):
        """Lazy load background removal (local rembg / u2net only when offline)."""
        if self._bg_service is None:
            from .background_removal import BackgroundRemovalService
            self._bg_service = BackgroundRemovalService()
        return self._bg_service

    def _get_enhancement_service(self):
        """Lazy load enhancement service."""
        if self._enhancement_service is None:
            from .enhancement import EnhancementService
            self._enhancement_service = EnhancementService()
        return self._enhancement_service

    def _get_upscaling(self):
        """Shared UpscalingService — uses active Real-ESRGAN when present."""
        if self._upscaling is None:
            from .upscaling import UpscalingService
            self._upscaling = UpscalingService()
        return self._upscaling
    
    def generate_variations(
        self,
        image: Image.Image,
        types: Optional[List[VariationType]] = None,
    ) -> List[Variation]:
        """
        Generate multiple variations of a product image.
        
        Args:
            image: Input PIL Image
            types: Specific variation types to generate (all 5 if None)
        
        Returns:
            List of Variation objects with generated images
        """
        if types is None:
            types = list(VariationType)
        
        variations = []
        
        with ThreadPoolExecutor(max_workers=5) as executor:
            futures = {}
            for var_type in types:
                future = executor.submit(self._generate_single_variation, image, var_type)
                futures[future] = var_type
            
            for future in futures:
                try:
                    variation = future.result()
                    if variation:
                        variations.append(variation)
                except Exception as e:
                    print(f"Failed to generate {futures[future]}: {e}")
        
        variations.sort(key=lambda v: list(VariationType).index(v.type))
        
        return variations
    
    def _generate_single_variation(
        self,
        image: Image.Image,
        var_type: VariationType,
    ) -> Optional[Variation]:
        """Generate a single variation of the specified type."""
        var_id = str(uuid.uuid4())[:8]
        
        generators = {
            VariationType.CLEAN_BG: self._create_clean_background,
            VariationType.ENHANCED: self._create_enhanced,
            VariationType.STUDIO: self._create_studio,
            VariationType.LIFESTYLE: self._create_lifestyle,
            VariationType.HIGH_CONTRAST: self._create_high_contrast,
        }
        
        descriptions = {
            VariationType.CLEAN_BG: "Clean white/transparent background",
            VariationType.ENHANCED: "Enhanced colors and sharpening",
            VariationType.STUDIO: "Professional studio with soft shadow",
            VariationType.LIFESTYLE: "Lifestyle context with gradient background",
            VariationType.HIGH_CONTRAST: "High contrast for social media",
        }
        
        generator = generators.get(var_type)
        if not generator:
            return None
        
        try:
            result_image = generator(image.copy())
            return Variation(
                id=var_id,
                type=var_type,
                image=result_image,
                description=descriptions[var_type],
            )
        except Exception as e:
            print(f"Error generating {var_type}: {e}")
            return None
    
    def _create_clean_background(self, image: Image.Image) -> Image.Image:
        """Create clean white/transparent background version."""
        bg_service = self._get_bg_service()
        from .background_removal import BackgroundType
        
        result = bg_service.remove_background(
            image,
            background_type=BackgroundType.WHITE,
            edge_refinement=True,
        )
        
        return result
    
    def _create_enhanced(self, image: Image.Image) -> Image.Image:
        """Create enhanced version; Real-ESRGAN polish when that upscaler is active."""
        enhancement_service = self._get_enhancement_service()
        result = enhancement_service.enhance_for_fashion(image)

        upscaling = self._get_upscaling()
        registry = getattr(upscaling, "_registry", None)
        if registry is not None:
            try:
                active = registry.active_upscale_model()
            except Exception:
                active = None
            if active is not None and active.backend == "onnx" and registry.is_usable(active):
                # 2× SR then back to original size — detail recovery without changing layout.
                original_size = result.size
                polished = upscaling.upscale(result, scale=2, sharpen=False)
                result = polished.resize(original_size, Image.Resampling.LANCZOS)

        return result
    
    def _create_studio(self, image: Image.Image) -> Image.Image:
        """Create professional studio look with white bg and soft shadow."""
        bg_service = self._get_bg_service()
        from .background_removal import BackgroundType
        
        no_bg = bg_service.remove_background(
            image,
            background_type=BackgroundType.TRANSPARENT,
            edge_refinement=True,
        )
        
        result = self._add_soft_shadow(no_bg)
        
        return result
    
    def _create_lifestyle(self, image: Image.Image) -> Image.Image:
        """Create lifestyle version with gradient background."""
        bg_service = self._get_bg_service()
        from .background_removal import BackgroundType
        
        no_bg = bg_service.remove_background(
            image,
            background_type=BackgroundType.TRANSPARENT,
            edge_refinement=True,
        )
        
        result = self._add_gradient_background(no_bg)
        
        return result
    
    def _create_high_contrast(self, image: Image.Image) -> Image.Image:
        """Create high contrast version for social media."""
        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGB")
        
        enhancer = ImageEnhance.Contrast(image)
        result = enhancer.enhance(1.3)
        
        enhancer = ImageEnhance.Color(result)
        result = enhancer.enhance(1.25)
        
        enhancer = ImageEnhance.Brightness(result)
        result = enhancer.enhance(1.05)
        
        result = result.filter(
            ImageFilter.UnsharpMask(radius=2, percent=100, threshold=2)
        )
        
        result = ImageOps.autocontrast(result, cutoff=2)
        
        return result
    
    def _add_soft_shadow(self, image: Image.Image) -> Image.Image:
        """Add a soft drop shadow underneath the product."""
        if image.mode != "RGBA":
            image = image.convert("RGBA")
        
        padding = 50
        shadow_offset = 20
        
        new_width = image.width + padding * 2
        new_height = image.height + padding * 2 + shadow_offset
        
        result = Image.new("RGBA", (new_width, new_height), (255, 255, 255, 255))
        
        alpha = image.split()[3]
        
        shadow = Image.new("RGBA", image.size, (0, 0, 0, 0))
        shadow_alpha = alpha.point(lambda x: min(80, x))
        shadow.putalpha(shadow_alpha)
        
        shadow = shadow.filter(ImageFilter.GaussianBlur(radius=15))
        
        shadow_x = padding
        shadow_y = padding + shadow_offset
        result.paste(shadow, (shadow_x, shadow_y), shadow)
        
        result.paste(image, (padding, padding), image)
        
        return result.convert("RGB")
    
    def _add_gradient_background(self, image: Image.Image) -> Image.Image:
        """Add a subtle gradient background."""
        if image.mode != "RGBA":
            image = image.convert("RGBA")
        
        padding = 30
        new_width = image.width + padding * 2
        new_height = image.height + padding * 2
        
        gradient = Image.new("RGB", (new_width, new_height))
        draw = ImageDraw.Draw(gradient)
        
        top_color = (245, 247, 250)
        bottom_color = (225, 230, 240)
        
        for y in range(new_height):
            ratio = y / new_height
            r = int(top_color[0] + (bottom_color[0] - top_color[0]) * ratio)
            g = int(top_color[1] + (bottom_color[1] - top_color[1]) * ratio)
            b = int(top_color[2] + (bottom_color[2] - top_color[2]) * ratio)
            draw.line([(0, y), (new_width, y)], fill=(r, g, b))
        
        gradient = gradient.convert("RGBA")
        gradient.paste(image, (padding, padding), image)
        
        return gradient.convert("RGB")


variations_service = VariationsService()
