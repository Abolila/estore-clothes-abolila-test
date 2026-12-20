import path from "node:path";
import { VISUAL_SEARCH_MODEL_FILE } from "./constants";

export function visualSearchModelsDir(): string {
  const override = process.env.IMAGE_AI_MODELS_DIR?.trim();
  if (override) return path.resolve(/* turbopackIgnore: true */ override);
  return path.join(/* turbopackIgnore: true */ process.cwd(), "apps", "image-ai", "models");
}

export function visualSearchModelPath(): string {
  return path.join(/* turbopackIgnore: true */ visualSearchModelsDir(), VISUAL_SEARCH_MODEL_FILE);
}

/** Resolve a catalog image URL to a file under public/. Rejects traversal. */
export function resolvePublicImagePath(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (trimmed.includes("\0") || trimmed.includes("\\")) return null;
  const relative = trimmed.replace(/^\/+/, "");
  const publicRoot = path.join(/* turbopackIgnore: true */ process.cwd(), "public");
  const absolute = path.resolve(/* turbopackIgnore: true */ publicRoot, relative);
  const prefix = publicRoot.endsWith(path.sep) ? publicRoot : publicRoot + path.sep;
  if (absolute !== publicRoot && !absolute.startsWith(prefix)) return null;
  return absolute;
}
