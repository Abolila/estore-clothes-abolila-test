"""Optional Real-ESRGAN-style ONNX super-resolution (CPU, onnxruntime only)."""

import numpy as np
from PIL import Image

from services.model_registry import ModelDefinition, ModelRegistry


class OnnxUpscaleService:
    """Run 4× ONNX super-resolution when drop-in weights are present."""

    TILE = 256
    TILE_PAD = 10

    def __init__(self, registry: ModelRegistry):
        self.registry = registry

    def upscale(
        self,
        image: Image.Image,
        model: ModelDefinition,
        target_scale: int = 4,
    ) -> Image.Image:
        if target_scale not in (2, 4):
            raise ValueError("Scale must be 2 or 4")

        session = self.registry.get_onnx_session(model)
        input_name = session.get_inputs()[0].name

        if image.mode != "RGB":
            rgba = image.mode == "RGBA"
            alpha = image.split()[-1] if rgba else None
            rgb = image.convert("RGB")
            result = self._run_model(rgb, session, input_name, model.scale)
            if target_scale == 2 and model.scale == 4:
                result = result.resize(
                    (image.width * 2, image.height * 2), Image.Resampling.LANCZOS
                )
            if rgba and alpha is not None:
                alpha_up = alpha.resize(result.size, Image.Resampling.LANCZOS)
                result = result.convert("RGBA")
                result.putalpha(alpha_up)
            return result

        result = self._run_model(image, session, input_name, model.scale)
        if target_scale == 2 and model.scale == 4:
            result = result.resize(
                (image.width * 2, image.height * 2), Image.Resampling.LANCZOS
            )
        return result

    def _run_model(
        self,
        image: Image.Image,
        session,
        input_name: str,
        model_scale: int,
    ) -> Image.Image:
        h, w = image.height, image.width
        if h <= self.TILE and w <= self.TILE:
            return self._infer_tile(image, session, input_name)

        return self._infer_tiled(image, session, input_name, scale=model_scale)

    def _infer_tile(self, image: Image.Image, session, input_name: str) -> Image.Image:
        arr = np.asarray(image, dtype=np.float32) / 255.0
        arr = arr.transpose(2, 0, 1)[np.newaxis, ...]
        out = session.run(None, {input_name: arr})[0]
        out = np.clip(out[0].transpose(1, 2, 0) * 255.0, 0, 255).astype(np.uint8)
        return Image.fromarray(out)

    def _infer_tiled(
        self, image: Image.Image, session, input_name: str, scale: int = 4
    ) -> Image.Image:
        img_np = np.asarray(image)
        h, w = img_np.shape[:2]

        out_h, out_w = h * scale, w * scale
        output = np.zeros((out_h, out_w, 3), dtype=np.uint8)

        for y in range(0, h, self.TILE):
            for x in range(0, w, self.TILE):
                y_end = min(y + self.TILE, h)
                x_end = min(x + self.TILE, w)
                y_pad = max(y - self.TILE_PAD, 0)
                x_pad = max(x - self.TILE_PAD, 0)
                y_end_pad = min(y_end + self.TILE_PAD, h)
                x_end_pad = min(x_end + self.TILE_PAD, w)

                tile = img_np[y_pad:y_end_pad, x_pad:x_end_pad]
                tile_img = Image.fromarray(tile)
                tile_out = self._infer_tile(tile_img, session, input_name)
                tile_out_np = np.asarray(tile_out)

                inner_y = (y - y_pad) * scale
                inner_x = (x - x_pad) * scale
                inner_h = (y_end - y) * scale
                inner_w = (x_end - x) * scale

                out_y = y * scale
                out_x = x * scale
                output[out_y : out_y + inner_h, out_x : out_x + inner_w] = tile_out_np[
                    inner_y : inner_y + inner_h, inner_x : inner_x + inner_w
                ]

        return Image.fromarray(output)