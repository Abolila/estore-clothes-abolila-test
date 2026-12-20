import { VISUAL_SEARCH_MAX_BYTES } from "./constants";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/jpg"]);

export function sniffImageMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export function validateVisualSearchImage(
  buffer: Buffer,
  declaredType?: string | null,
): { ok: true; mime: string } | { ok: false; error: string } {
  if (!buffer.length) return { ok: false, error: "Empty file" };
  if (buffer.length > VISUAL_SEARCH_MAX_BYTES) {
    return { ok: false, error: "Image is too large" };
  }
  const sniffed = sniffImageMime(buffer);
  if (!sniffed) return { ok: false, error: "Unsupported image type" };
  if (declaredType && declaredType !== "application/octet-stream" && !ALLOWED.has(declaredType)) {
    return { ok: false, error: "Unsupported image type" };
  }
  return { ok: true, mime: sniffed };
}
