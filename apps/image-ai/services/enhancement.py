"""Image enhancement service for color correction and optimization."""

from dataclasses import dataclass
from typing import Optional, Tuple

from PIL import Image, ImageEnhance, ImageFilter
import numpy as np


@dataclass
class EnhancementSettings:
    """Settings for image enhancement."""
    brightness: float = 1.0  # 0.5-1.5
    contrast: float = 1.0    # 0.5-1.5
    saturation: float = 1.0  # 0.5-1.5
    sharpness: float = 1.0   # 0.5-2.0
    auto_white_balance: bool = True
    auto_levels: bool = True


class EnhancementService:
    """Service for automatic and manual image enhancement."""
    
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
        
        if settings.auto_white_balance:
            result = self._apply_white_balance(result)
        
        if settings.auto_levels:
            result = self._auto_levels(result)
        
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
        Analyzes the image and applies appropriate corrections.
        """
        settings = self._auto_detect_settings(image)
        return self.enhance(image, settings)
    
    def _auto_detect_settings(self, image: Image.Image) -> EnhancementSettings:
        """Analyze image and determine optimal enhancement settings."""
        if image.mode not in ("RGB", "RGBA"):
            img_rgb = image.convert("RGB")
        else:
            img_rgb = image
        
        arr = np.array(img_rgb)
        
        brightness = np.mean(arr) / 255.0
        brightness_factor = 1.0
        if brightness < 0.4:
            brightness_factor = 1.0 + (0.5 - brightness) * 0.5
        elif brightness > 0.7:
            brightness_factor = 1.0 - (brightness - 0.5) * 0.3
        
        std_dev = np.std(arr) / 255.0
        contrast_factor = 1.0
        if std_dev < 0.2:
            contrast_factor = 1.1
        elif std_dev > 0.35:
            contrast_factor = 0.95
        
        if len(arr.shape) == 3 and arr.shape[2] >= 3:
            r_mean = np.mean(arr[:, :, 0])
            g_mean = np.mean(arr[:, :, 1])
            b_mean = np.mean(arr[:, :, 2])
            color_variation = np.std([r_mean, g_mean, b_mean]) / 255.0
            saturation_factor = 1.0 if color_variation > 0.05 else 1.1
        else:
            saturation_factor = 1.0
        
        sharpness_factor = 1.2  # Slight sharpening is usually beneficial for product photos
        
        return EnhancementSettings(
            brightness=max(0.5, min(1.5, brightness_factor)),
            contrast=max(0.5, min(1.5, contrast_factor)),
            saturation=max(0.5, min(1.5, saturation_factor)),
            sharpness=max(0.5, min(2.0, sharpness_factor)),
            auto_white_balance=True,
            auto_levels=True,
        )
    
    def _apply_white_balance(self, image: Image.Image) -> Image.Image:
        """Apply automatic white balance correction."""
        arr = np.array(image, dtype=np.float32)
        
        if len(arr.shape) != 3 or arr.shape[2] < 3:
            return image
        
        r_avg = np.mean(arr[:, :, 0])
        g_avg = np.mean(arr[:, :, 1])
        b_avg = np.mean(arr[:, :, 2])
        
        gray_avg = (r_avg + g_avg + b_avg) / 3
        
        if r_avg > 0:
            arr[:, :, 0] = arr[:, :, 0] * (gray_avg / r_avg)
        if g_avg > 0:
            arr[:, :, 1] = arr[:, :, 1] * (gray_avg / g_avg)
        if b_avg > 0:
            arr[:, :, 2] = arr[:, :, 2] * (gray_avg / b_avg)
        
        arr = np.clip(arr, 0, 255).astype(np.uint8)
        
        return Image.fromarray(arr)
    
    def _auto_levels(self, image: Image.Image) -> Image.Image:
        """Apply automatic levels adjustment (histogram stretching)."""
        arr = np.array(image, dtype=np.float32)
        
        for i in range(min(3, arr.shape[2]) if len(arr.shape) == 3 else 1):
            if len(arr.shape) == 3:
                channel = arr[:, :, i]
            else:
                channel = arr
            
            p_low = np.percentile(channel, 1)
            p_high = np.percentile(channel, 99)
            
            if p_high > p_low:
                channel = (channel - p_low) * (255 / (p_high - p_low))
                channel = np.clip(channel, 0, 255)
                
                if len(arr.shape) == 3:
                    arr[:, :, i] = channel
                else:
                    arr = channel
        
        return Image.fromarray(arr.astype(np.uint8))
    
    def color_correct(
        self,
        image: Image.Image,
        temperature: float = 0.0,  # -1.0 (cool) to 1.0 (warm)
        tint: float = 0.0,         # -1.0 (green) to 1.0 (magenta)
    ) -> Image.Image:
        """Apply color temperature and tint adjustments."""
        arr = np.array(image, dtype=np.float32)
        
        if len(arr.shape) != 3 or arr.shape[2] < 3:
            return image
        
        if temperature != 0:
            temp_adjust = temperature * 30
            arr[:, :, 0] = arr[:, :, 0] + temp_adjust  # Red
            arr[:, :, 2] = arr[:, :, 2] - temp_adjust  # Blue
        
        if tint != 0:
            tint_adjust = tint * 20
            arr[:, :, 1] = arr[:, :, 1] - tint_adjust  # Green
            arr[:, :, 0] = arr[:, :, 0] + tint_adjust * 0.5
            arr[:, :, 2] = arr[:, :, 2] + tint_adjust * 0.5
        
        arr = np.clip(arr, 0, 255).astype(np.uint8)
        
        return Image.fromarray(arr)
    
    def enhance_for_fashion(self, image: Image.Image) -> Image.Image:
        """
        Optimized enhancement for fashion/product photography.
        Preserves color accuracy while enhancing details.
        """
        result = image.copy()
        
        if result.mode not in ("RGB", "RGBA"):
            result = result.convert("RGB")
        
        result = self._apply_white_balance(result)
        
        result = self._auto_levels(result)
        
        enhancer = ImageEnhance.Contrast(result)
        result = enhancer.enhance(1.05)
        
        enhancer = ImageEnhance.Color(result)
        result = enhancer.enhance(1.08)
        
        result = result.filter(
            ImageFilter.UnsharpMask(radius=1.5, percent=80, threshold=2)
        )
        
        return result


enhancement_service = EnhancementService()
