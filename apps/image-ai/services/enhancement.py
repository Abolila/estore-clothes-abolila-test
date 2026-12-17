"""Image enhancement service using Pillow (CPU-friendly, no GPU required)."""

from dataclasses import dataclass
from typing import Optional

from PIL import Image, ImageEnhance, ImageFilter, ImageOps


@dataclass
class EnhancementSettings:
    """Settings for image enhancement."""
    brightness: float = 1.0  # 0.5-1.5
    contrast: float = 1.0    # 0.5-1.5
    saturation: float = 1.0  # 0.5-1.5
    sharpness: float = 1.0   # 0.5-2.0
    auto_contrast: bool = True
    auto_color: bool = True


class EnhancementService:
    """Service for automatic and manual image enhancement using Pillow."""
    
    def enhance(
        self,
        image: Image.Image,
        settings: Optional[EnhancementSettings] = None,
    ) -> Image.Image:
        """
        Apply enhancement settings to an image.
        
        Args:
            image: Input PIL Image
            settings: Enhancement settings (uses auto settings if None)
        
        Returns:
            Enhanced image
        """
        if settings is None:
            settings = self._auto_detect_settings(image)
        
        result = image.copy()
        
        if result.mode not in ("RGB", "RGBA"):
            result = result.convert("RGB")
        
        if settings.auto_contrast:
            result = self._apply_auto_contrast(result)
        
        if settings.auto_color:
            result = self._apply_auto_color(result)
        
        if settings.brightness != 1.0:
            enhancer = ImageEnhance.Brightness(result)
            result = enhancer.enhance(settings.brightness)
        
        if settings.contrast != 1.0:
            enhancer = ImageEnhance.Contrast(result)
            result = enhancer.enhance(settings.contrast)
        
        if settings.saturation != 1.0:
            enhancer = ImageEnhance.Color(result)
            result = enhancer.enhance(settings.saturation)
        
        if settings.sharpness != 1.0:
            enhancer = ImageEnhance.Sharpness(result)
            result = enhancer.enhance(settings.sharpness)
        
        return result
    
    def auto_enhance(self, image: Image.Image) -> Image.Image:
        """
        Automatically enhance an image with optimal settings.
        Uses Pillow's built-in auto functions.
        """
        settings = self._auto_detect_settings(image)
        return self.enhance(image, settings)
    
    def _auto_detect_settings(self, image: Image.Image) -> EnhancementSettings:
        """Analyze image and determine optimal enhancement settings."""
        if image.mode not in ("RGB", "RGBA"):
            img_rgb = image.convert("RGB")
        else:
            img_rgb = image
        
        stat = img_rgb.convert("L").getextrema()
        brightness_range = stat[1] - stat[0]
        
        brightness_factor = 1.0
        contrast_factor = 1.0
        
        if brightness_range < 200:
            contrast_factor = 1.1
        
        histogram = img_rgb.convert("L").histogram()
        total_pixels = sum(histogram)
        dark_pixels = sum(histogram[:85])
        bright_pixels = sum(histogram[170:])
        
        if dark_pixels / total_pixels > 0.5:
            brightness_factor = 1.15
        elif bright_pixels / total_pixels > 0.5:
            brightness_factor = 0.95
        
        sharpness_factor = 1.2
        saturation_factor = 1.05
        
        return EnhancementSettings(
            brightness=max(0.5, min(1.5, brightness_factor)),
            contrast=max(0.5, min(1.5, contrast_factor)),
            saturation=max(0.5, min(1.5, saturation_factor)),
            sharpness=max(0.5, min(2.0, sharpness_factor)),
            auto_contrast=True,
            auto_color=True,
        )
    
    def _apply_auto_contrast(self, image: Image.Image) -> Image.Image:
        """Apply Pillow's auto contrast (histogram stretching)."""
        try:
            if image.mode == "RGBA":
                r, g, b, a = image.split()
                rgb = Image.merge("RGB", (r, g, b))
                rgb = ImageOps.autocontrast(rgb, cutoff=1)
                r, g, b = rgb.split()
                return Image.merge("RGBA", (r, g, b, a))
            else:
                return ImageOps.autocontrast(image, cutoff=1)
        except Exception:
            return image
    
    def _apply_auto_color(self, image: Image.Image) -> Image.Image:
        """Apply automatic color balancing using Pillow."""
        try:
            if image.mode == "RGBA":
                r, g, b, a = image.split()
                rgb = Image.merge("RGB", (r, g, b))
                rgb = ImageOps.equalize(rgb)
                
                original_rgb = Image.merge("RGB", image.split()[:3])
                rgb = Image.blend(original_rgb, rgb, 0.15)
                
                r, g, b = rgb.split()
                return Image.merge("RGBA", (r, g, b, a))
            else:
                equalized = ImageOps.equalize(image)
                return Image.blend(image, equalized, 0.15)
        except Exception:
            return image
    
    def sharpen(self, image: Image.Image, amount: float = 1.0) -> Image.Image:
        """Apply sharpening using Pillow's UnsharpMask."""
        return image.filter(
            ImageFilter.UnsharpMask(
                radius=1.5,
                percent=int(50 * amount),
                threshold=3
            )
        )
    
    def color_correct(
        self,
        image: Image.Image,
        temperature: float = 0.0,  # -1.0 (cool) to 1.0 (warm)
    ) -> Image.Image:
        """Apply color temperature adjustment using Pillow."""
        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGB")
        
        if temperature == 0:
            return image
        
        if image.mode == "RGBA":
            r, g, b, a = image.split()
        else:
            r, g, b = image.split()
            a = None
        
        if temperature > 0:
            r = r.point(lambda x: min(255, int(x * (1 + temperature * 0.1))))
            b = b.point(lambda x: max(0, int(x * (1 - temperature * 0.1))))
        else:
            r = r.point(lambda x: max(0, int(x * (1 + temperature * 0.1))))
            b = b.point(lambda x: min(255, int(x * (1 - temperature * 0.1))))
        
        if a:
            return Image.merge("RGBA", (r, g, b, a))
        else:
            return Image.merge("RGB", (r, g, b))
    
    def enhance_for_fashion(self, image: Image.Image) -> Image.Image:
        """
        Optimized enhancement for fashion/product photography.
        Preserves color accuracy while enhancing details.
        """
        result = image.copy()
        
        if result.mode not in ("RGB", "RGBA"):
            result = result.convert("RGB")
        
        result = self._apply_auto_contrast(result)
        
        enhancer = ImageEnhance.Contrast(result)
        result = enhancer.enhance(1.05)
        
        enhancer = ImageEnhance.Color(result)
        result = enhancer.enhance(1.08)
        
        result = result.filter(
            ImageFilter.UnsharpMask(radius=1.5, percent=80, threshold=2)
        )
        
        return result


enhancement_service = EnhancementService()
