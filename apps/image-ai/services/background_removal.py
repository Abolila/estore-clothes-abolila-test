"""Background removal service using rembg with **local** U²-Net weights only."""

from enum import Enum
from typing import Optional, Tuple

from PIL import Image, ImageFilter

from services.local_paths import (
    configure_rembg_home,
    offline_mode,
    require_local_file,
    u2net_onnx_path,
)


class BackgroundType(str, Enum):
    TRANSPARENT = "transparent"
    WHITE = "white"
    BLACK = "black"
    CUSTOM = "custom"


class BackgroundRemovalService:
    """Service for removing and replacing image backgrounds using CPU."""

    def __init__(self):
        self._session = None
        self._model_loaded = False
        self._model_path: Optional[str] = None
        self._load_error: Optional[str] = None

    def _ensure_model_loaded(self):
        """Lazy-load rembg with a local ONNX path — never triggers rembg auto-download."""
        if self._model_loaded:
            return

        configure_rembg_home()
        try:
            path = require_local_file(u2net_onnx_path(), "U²-Net (rembg)")
            from rembg import new_session

            # u2net_custom uses model_path as-is and does not call pooch/network.
            self._session = new_session("u2net_custom", model_path=str(path))
            self._model_path = str(path)
            self._load_error = None
        except FileNotFoundError as e:
            self._session = None
            self._model_path = None
            self._load_error = str(e)
            if offline_mode():
                print(f"Local U²-Net unavailable (offline mode): {e}")
        except Exception as e:
            self._session = None
            self._model_path = None
            self._load_error = str(e)
            print(f"Failed to load rembg session from local weights: {e}")
        self._model_loaded = True

    @property
    def local_model_ready(self) -> bool:
        self._ensure_model_loaded()
        return self._session is not None

    @property
    def local_model_path(self) -> Optional[str]:
        self._ensure_model_loaded()
        return self._model_path

    @property
    def load_error(self) -> Optional[str]:
        self._ensure_model_loaded()
        return self._load_error

    def remove_background(
        self,
        image: Image.Image,
        background_type: BackgroundType = BackgroundType.TRANSPARENT,
        custom_color: Optional[Tuple[int, int, int]] = None,
        edge_refinement: bool = True,
        alpha_matting: bool = False,
    ) -> Image.Image:
        """
        Remove background from an image using rembg (CPU) with vendored weights.
        """
        self._ensure_model_loaded()

        if self._session is None:
            if offline_mode():
                raise RuntimeError(
                    self._load_error
                    or "Background removal model not available offline. "
                    "Run: pnpm image-ai:models"
                )
            # Non-offline escape hatch (not recommended): rembg may download.
            try:
                from rembg import new_session

                print("WARNING: IMAGE_AI_OFFLINE=0 — rembg may download u2net on first use")
                self._session = new_session("u2net")
            except Exception as e:
                print(f"rembg network fallback failed: {e}, using heuristic fallback")
                result = self._fallback_remove_background(image)
                if edge_refinement:
                    result = self._refine_edges(result)
                return self._apply_background(result, background_type, custom_color)

        try:
            from rembg import remove

            remove_kwargs = {"post_process_mask": edge_refinement, "session": self._session}
            if alpha_matting:
                remove_kwargs["alpha_matting"] = True
                remove_kwargs["alpha_matting_foreground_threshold"] = 240
                remove_kwargs["alpha_matting_background_threshold"] = 10

            result = remove(image, **remove_kwargs)

        except ImportError:
            result = self._fallback_remove_background(image)
        except Exception as e:
            print(f"rembg failed: {e}, using fallback")
            result = self._fallback_remove_background(image)

        if edge_refinement:
            result = self._refine_edges(result)

        result = self._apply_background(result, background_type, custom_color)

        return result

    def _fallback_remove_background(self, image: Image.Image) -> Image.Image:
        """Simple fallback using edge detection when rembg is unavailable."""
        if image.mode != "RGBA":
            image = image.convert("RGBA")

        gray = image.convert("L")

        threshold = 240
        mask = gray.point(lambda x: 255 if x < threshold else 0)

        mask = mask.filter(ImageFilter.MedianFilter(size=3))

        result = image.copy()
        result.putalpha(mask)

        return result

    def _refine_edges(self, image: Image.Image) -> Image.Image:
        """Apply edge refinement to smooth jagged edges."""
        if image.mode != "RGBA":
            return image

        try:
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
        """
        return self.remove_background(
            image,
            background_type=output_background,
            edge_refinement=True,
            alpha_matting=False,
        )


background_removal_service = BackgroundRemovalService()
