/**
 * Setup/build-time download of the local CLIP vision ONNX.
 * Query-time inference must never call this script.
 *
 * Reads URL + checksums from apps/image-ai/models/manifest.json.
 */
import { createHash } from "node:crypto";
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = resolve(ROOT, "apps/image-ai/models/manifest.json");
const MODEL_IDS = [
  "clip-vit-b32-vision",
  "clip-vit-b32-text",
  "clip-vocab",
  "clip-merges",
  "rembg-u2net",
];

function hashFile(path, algo) {
  const h = createHash(algo);
  h.update(readFileSync(path));
  return h.digest("hex");
}

function loadModels() {
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  return MODEL_IDS.map((id) => {
    const model = (manifest.models || []).find((m) => m.id === id);
    if (!model) throw new Error(`${id} missing from manifest.json`);
    return model;
  });
}

function destPath(model) {
  const dir = process.env.IMAGE_AI_MODELS_DIR?.trim()
    ? resolve(process.env.IMAGE_AI_MODELS_DIR)
    : resolve(ROOT, "apps/image-ai/models");
  mkdirSync(dir, { recursive: true });
  return resolve(dir, model.filename);
}

function fileOk(path, model) {
  if (!existsSync(path)) return false;
  if (model.sha256 && hashFile(path, "sha256") !== model.sha256) return false;
  if (model.md5 && hashFile(path, "md5") !== model.md5) return false;
  return true;
}

async function download(url, dest) {
  const res = await fetch(url, {
    redirect: "follow",
    headers: { "User-Agent": "abolila-visual-search-setup/1.0" },
  });
  if (!res.ok || !res.body) {
    throw new Error(`Download failed HTTP ${res.status} for ${url}`);
  }
  const tmp = `${dest}.part`;
  await pipeline(Readable.fromWeb(res.body), createWriteStream(tmp));
  return tmp;
}

async function ensureModel(model) {
  const dest = destPath(model);
  if (fileOk(dest, model)) {
    console.log(`ensure-visual-search-model: ${model.filename} already present`);
    return;
  }
  if (!model.url) throw new Error(`${model.id} has no download URL`);
  console.log(`ensure-visual-search-model: downloading ${model.id}`);
  const tmp = await download(model.url, dest);
  const sha256 = hashFile(tmp, "sha256");
  const md5 = hashFile(tmp, "md5");
  if (model.sha256 && sha256 !== model.sha256) {
    unlinkSync(tmp);
    throw new Error(`sha256 mismatch for ${model.id}`);
  }
  if (model.md5 && md5 !== model.md5) {
    unlinkSync(tmp);
    throw new Error(`md5 mismatch for ${model.id}`);
  }
  renameSync(tmp, dest);
  console.log(
    `ensure-visual-search-model: wrote ${model.filename} (${statSync(dest).size} bytes)`,
  );
}

async function main() {
  for (const model of loadModels()) {
    await ensureModel(model);
  }
}

main().catch((err) => {
  console.error("ensure-visual-search-model:", err?.message || err);
  process.exit(1);
});
