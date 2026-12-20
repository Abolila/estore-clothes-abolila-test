"""Local CLIP ViT-B/32 vision embeddings (ONNX, CPU). Never downloads weights."""

from __future__ import annotations

from typing import List, Optional

import numpy as np
from PIL import Image

from services.local_paths import clip_onnx_path, offline_mode, require_local_file

CLIP_IMAGE_SIZE = 224
CLIP_MEAN = np.array([0.48145466, 0.4578275, 0.40821073], dtype=np.float32)
CLIP_STD = np.array([0.26862954, 0.26130258, 0.27577711], dtype=np.float32)
MODEL_ID = "clip-vit-b32-vision"
EMBED_DIM = 512


def preprocess_clip(image: Image.Image) -> np.ndarray:
    """Resize shortest edge to 224, center-crop, CLIP normalize. Returns NCHW float32."""
    rgb = image.convert("RGB")
    width, height = rgb.size
    if width <= 0 or height <= 0:
        raise ValueError("Image has invalid dimensions")
    if width < height:
        new_w, new_h = CLIP_IMAGE_SIZE, int(round(height * CLIP_IMAGE_SIZE / width))
    else:
        new_h, new_w = CLIP_IMAGE_SIZE, int(round(width * CLIP_IMAGE_SIZE / height))
    resized = rgb.resize((new_w, new_h), Image.Resampling.BICUBIC)
    left = max(0, (new_w - CLIP_IMAGE_SIZE) // 2)
    top = max(0, (new_h - CLIP_IMAGE_SIZE) // 2)
    cropped = resized.crop((left, top, left + CLIP_IMAGE_SIZE, top + CLIP_IMAGE_SIZE))
    arr = np.asarray(cropped).astype(np.float32) / 255.0
    arr = (arr - CLIP_MEAN) / CLIP_STD
    return np.transpose(arr, (2, 0, 1))[None, ...].astype(np.float32)


def l2_normalize(vec: np.ndarray) -> np.ndarray:
    norm = float(np.linalg.norm(vec))
    if norm <= 1e-12:
        return vec.astype(np.float32)
    return (vec / norm).astype(np.float32)


class ClipEmbedService:
    """Lazy-load local CLIP ONNX. Inference never hits the network."""

    def __init__(self) -> None:
        self._session = None
        self._load_error: Optional[str] = None

    @property
    def model_path(self):
        return clip_onnx_path()

    @property
    def ready(self) -> bool:
        return self.model_path.is_file()

    def _ensure_session(self):
        if self._session is not None:
            return self._session
        path = self.model_path
        if offline_mode() or True:
            # Always require a local file: this service never downloads at runtime.
            require_local_file(path, "CLIP ViT-B/32 vision")
        import onnxruntime as ort

        self._session = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
        return self._session

    def embed_image(self, image: Image.Image) -> List[float]:
        session = self._ensure_session()
        pixel_values = preprocess_clip(image)
        outputs = session.run(None, {"pixel_values": pixel_values})
        vec = np.asarray(outputs[0][0], dtype=np.float32)
        if vec.shape[0] != EMBED_DIM:
            raise RuntimeError(f"Unexpected CLIP embedding dim {vec.shape}")
        return l2_normalize(vec).tolist()


_service: Optional[ClipEmbedService] = None


def get_clip_embed_service() -> ClipEmbedService:
    global _service
    if _service is None:
        _service = ClipEmbedService()
    return _service
