"""Load models.yaml, track optional ONNX drop-ins, and active model selection."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional

import yaml

from services.local_paths import clip_onnx_path, models_dir, offline_mode, u2net_onnx_path

CAPABILITIES = ("upscale", "background", "embed")


@dataclass
class ModelDefinition:
    id: str
    name: str
    capability: str
    backend: str
    builtin: bool = False
    optional: bool = False
    path: Optional[str] = None
    scale: int = 4
    origin: Optional[str] = None
    license: Optional[str] = None
    description_en: Optional[str] = None
    description_ar: Optional[str] = None
    checksum_sha256: Optional[str] = None

    def resolve_path(self, base_dir: Path) -> Optional[Path]:
        if not self.path:
            return None
        # Absolute / env-override friendly: rembg u2net uses models_dir()
        if self.id == "rembg-u2net":
            return u2net_onnx_path()
        if self.id == "clip-vit-b32-vision":
            return clip_onnx_path()
        candidate = Path(self.path)
        if candidate.is_absolute():
            return candidate.resolve()
        return (base_dir / self.path).resolve()


@dataclass
class ModelRegistry:
    base_dir: Path
    catalog_path: Path
    local_path: Path
    version: int = 1
    active: Dict[str, str] = field(default_factory=dict)
    models: List[ModelDefinition] = field(default_factory=list)
    _onnx_sessions: Dict[str, Any] = field(default_factory=dict, repr=False)

    @classmethod
    def from_env(cls) -> "ModelRegistry":
        base = Path(os.getenv("IMAGE_AI_ROOT", Path(__file__).resolve().parent.parent))
        catalog = Path(os.getenv("MODELS_YAML", base / "models.yaml"))
        local = Path(os.getenv("MODELS_LOCAL_YAML", base / "models.local.yaml"))
        registry = cls(base_dir=base, catalog_path=catalog, local_path=local)
        registry.reload()
        return registry

    def reload(self) -> Dict[str, Any]:
        """Re-read YAML from disk; clears cached ONNX sessions."""
        self._onnx_sessions.clear()

        if not self.catalog_path.is_file():
            raise FileNotFoundError(f"Model catalog not found: {self.catalog_path}")

        with open(self.catalog_path, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f) or {}

        self.version = int(data.get("version", 1))
        self.active = dict(data.get("active") or {})
        defaults = {
            "upscale": "pillow-lanczos",
            "background": "rembg-u2net",
            "embed": "clip-vit-b32-vision",
        }
        for cap in CAPABILITIES:
            self.active.setdefault(cap, defaults[cap])

        if self.local_path.is_file():
            with open(self.local_path, "r", encoding="utf-8") as f:
                overlay = yaml.safe_load(f) or {}
            overlay_active = overlay.get("active") or {}
            self.active.update({k: v for k, v in overlay_active.items() if k in CAPABILITIES})

        self.models = []
        for raw in data.get("models") or []:
            self.models.append(
                ModelDefinition(
                    id=raw["id"],
                    name=raw["name"],
                    capability=raw["capability"],
                    backend=raw["backend"],
                    builtin=bool(raw.get("builtin", False)),
                    optional=bool(raw.get("optional", False)),
                    path=raw.get("path"),
                    scale=int(raw.get("scale", 4)),
                    origin=raw.get("origin"),
                    license=raw.get("license"),
                    description_en=raw.get("description_en"),
                    description_ar=raw.get("description_ar"),
                    checksum_sha256=raw.get("checksum_sha256") or raw.get("sha256"),
                )
            )

        self._resolve_active_to_available()
        return {
            "version": self.version,
            "active": self.active,
            "model_count": len(self.models),
            "offline": offline_mode(),
            "models_dir": str(models_dir()),
        }

    # Prefer photo/anime Real-ESRGAN when present; Pillow last.
    _UPSCALE_PREFERENCE = (
        "realesrgan-x4plus-anime",
        "realesrgan-x4plus",
        "realesr-animevideov3",
        "pillow-lanczos",
    )

    def _resolve_active_to_available(self) -> None:
        """Fall back when the active file is missing; prefer Real-ESRGAN when present."""
        for cap in CAPABILITIES:
            model = self.get_model(self.active.get(cap, ""))
            if model is None or not self.is_usable(model):
                fallback = self._default_for(cap)
                if fallback:
                    self.active[cap] = fallback.id

    def _default_for(self, capability: str) -> Optional[ModelDefinition]:
        if capability == "upscale":
            for model_id in self._UPSCALE_PREFERENCE:
                m = self.get_model(model_id)
                if m is not None and self.is_usable(m):
                    return m
        for m in self.models:
            if m.capability == capability and m.builtin and self.is_usable(m):
                return m
        for m in self.models:
            if m.capability == capability and self.is_usable(m):
                return m
        return None

    def get_model(self, model_id: str) -> Optional[ModelDefinition]:
        for m in self.models:
            if m.id == model_id:
                return m
        return None

    def is_file_present(self, model: ModelDefinition) -> bool:
        # Pillow has no weight file.
        if model.backend == "pillow":
            return True
        # rembg + onnx require a local file under models/ (or IMAGE_AI_MODELS_DIR).
        if model.backend in ("rembg", "onnx"):
            resolved = model.resolve_path(self.base_dir)
            return resolved is not None and resolved.is_file()
        if model.builtin:
            return True
        resolved = model.resolve_path(self.base_dir)
        return resolved is not None and resolved.is_file()

    def is_usable(self, model: ModelDefinition) -> bool:
        if model.backend == "pillow" and model.builtin:
            return True
        if model.backend in ("onnx", "rembg"):
            return self.is_file_present(model)
        if model.builtin:
            return True
        return False

    def activate(self, capability: str, model_id: str) -> Dict[str, Any]:
        if capability not in CAPABILITIES:
            raise ValueError(f"Unknown capability: {capability}")

        model = self.get_model(model_id)
        if model is None:
            raise ValueError(f"Unknown model id: {model_id}")
        if model.capability != capability:
            raise ValueError(f"Model {model_id} is for {model.capability}, not {capability}")
        if not self.is_usable(model):
            raise ValueError(
                f"Model {model_id} is not usable (missing file: {model.path}). "
                "Add the ONNX drop-in or choose a builtin model."
            )

        self.active[capability] = model_id
        self._persist_local_active()
        self._onnx_sessions.pop(model_id, None)
        return {"capability": capability, "active": model_id}

    def _persist_local_active(self) -> None:
        payload = {"active": dict(self.active)}
        self.local_path.parent.mkdir(parents=True, exist_ok=True)
        with open(self.local_path, "w", encoding="utf-8") as f:
            yaml.safe_dump(payload, f, sort_keys=False, allow_unicode=True)

    def list_models(self) -> List[Dict[str, Any]]:
        items: List[Dict[str, Any]] = []
        for m in self.models:
            items.append(
                {
                    "id": m.id,
                    "name": m.name,
                    "capability": m.capability,
                    "backend": m.backend,
                    "builtin": m.builtin,
                    "optional": m.optional,
                    "origin": m.origin,
                    "license": m.license,
                    "scale": m.scale,
                    "path": m.path,
                    "file_present": self.is_file_present(m),
                    "usable": self.is_usable(m),
                    "active": self.active.get(m.capability) == m.id,
                    "checksum_sha256": m.checksum_sha256,
                    "description_en": m.description_en,
                    "description_ar": m.description_ar,
                }
            )
        return items

    def offline_status(self) -> Dict[str, Any]:
        rembg = self.get_model("rembg-u2net")
        clip = self.get_model("clip-vit-b32-vision")
        return {
            "offline": offline_mode(),
            "models_dir": str(models_dir()),
            "u2net_present": rembg is not None and self.is_file_present(rembg),
            "u2net_path": str(u2net_onnx_path()),
            "clip_present": clip is not None and self.is_file_present(clip),
            "clip_path": str(clip_onnx_path()),
        }

    def active_upscale_model(self) -> ModelDefinition:
        model_id = self.active.get("upscale", "pillow-lanczos")
        model = self.get_model(model_id)
        if model is None or not self.is_usable(model):
            model = self._default_for("upscale")
        if model is None:
            raise RuntimeError("No upscale model available")
        return model

    def get_onnx_session(self, model: ModelDefinition):
        if model.id in self._onnx_sessions:
            return self._onnx_sessions[model.id]

        path = model.resolve_path(self.base_dir)
        if path is None or not path.is_file():
            raise FileNotFoundError(f"ONNX model file missing: {model.path}")

        import onnxruntime as ort

        providers = ["CPUExecutionProvider"]
        session = ort.InferenceSession(str(path), providers=providers)
        self._onnx_sessions[model.id] = session
        return session


_registry: Optional[ModelRegistry] = None


def get_model_registry() -> ModelRegistry:
    global _registry
    if _registry is None:
        _registry = ModelRegistry.from_env()
    return _registry