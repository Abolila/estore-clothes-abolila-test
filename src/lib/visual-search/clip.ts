/**
 * Local CLIP ViT-B/32 vision encoder.
 * Loads ONNX from disk only — never downloads HuggingFace/CDN weights at query time.
 */
import { existsSync } from "node:fs";
import sharp from "sharp";
import {
  VISUAL_SEARCH_DIM,
  VISUAL_SEARCH_MODEL_ID,
} from "./constants";
import { visualSearchModelPath } from "./paths";

const SIZE = 224;
const MEAN = [0.48145466, 0.4578275, 0.40821073] as const;
const STD = [0.26862954, 0.26130258, 0.27577711] as const;

type OrtModule = typeof import("onnxruntime-node");
type Session = import("onnxruntime-node").InferenceSession;

let sessionPromise: Promise<Session> | null = null;
/** onnxruntime-node CLIP runs are not safe concurrently, and default thread pools drift. */
let embedQueue: Promise<unknown> = Promise.resolve();

function enqueueEmbed<T>(task: () => Promise<T>): Promise<T> {
  const run = embedQueue.then(task, task);
  embedQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function visualSearchModelPresent(): boolean {
  return existsSync(visualSearchModelPath());
}

export function visualSearchOffline(): boolean {
  const raw = (process.env.IMAGE_AI_OFFLINE ?? "1").trim().toLowerCase();
  return raw !== "0" && raw !== "false" && raw !== "no" && raw !== "off";
}

async function loadOrt(): Promise<OrtModule> {
  return import("onnxruntime-node");
}

async function getSession(): Promise<Session> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const modelPath = visualSearchModelPath();
      if (!existsSync(modelPath)) {
        throw new Error(
          `CLIP weights missing at ${modelPath}. Run pnpm image-ai:models during setup — not at query time.`,
        );
      }
      const ort = await loadOrt();
      // Single-threaded sequential CPU: default pools made the same JPEG embed differently.
      return ort.InferenceSession.create(modelPath, {
        intraOpNumThreads: 1,
        interOpNumThreads: 1,
        executionMode: "sequential",
      });
    })().catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

export async function preprocessClipImage(buffer: Buffer): Promise<Float32Array> {
  const rotated = sharp(buffer, { failOn: "none", animated: false }).rotate();
  const meta = await rotated.metadata();
  const width = meta.width ?? SIZE;
  const height = meta.height ?? SIZE;
  if (width < 1 || height < 1) {
    throw new Error("Invalid image dimensions");
  }

  let resizedW: number;
  let resizedH: number;
  if (width < height) {
    resizedW = SIZE;
    resizedH = Math.max(SIZE, Math.round((height * SIZE) / width));
  } else {
    resizedH = SIZE;
    resizedW = Math.max(SIZE, Math.round((width * SIZE) / height));
  }

  const left = Math.max(0, Math.floor((resizedW - SIZE) / 2));
  const top = Math.max(0, Math.floor((resizedH - SIZE) / 2));

  const { data, info } = await sharp(buffer, { failOn: "none", animated: false })
    .rotate()
    .resize(resizedW, resizedH, { kernel: "cubic", fit: "fill" })
    .extract({ left, top, width: SIZE, height: SIZE })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = info.channels;
  const out = new Float32Array(3 * SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const src = (y * SIZE + x) * channels;
      for (let c = 0; c < 3; c++) {
        const value = (channels === 1 ? data[src] : data[src + c]) / 255;
        out[c * SIZE * SIZE + y * SIZE + x] = (value - MEAN[c]) / STD[c];
      }
    }
  }
  return out;
}

function l2Normalize(values: Float32Array | number[]): number[] {
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i] * values[i];
  const norm = Math.sqrt(sum);
  const out = new Array<number>(values.length);
  if (norm <= 1e-12) {
    for (let i = 0; i < values.length; i++) out[i] = values[i];
    return out;
  }
  for (let i = 0; i < values.length; i++) out[i] = values[i] / norm;
  return out;
}

export async function embedImageBuffer(buffer: Buffer): Promise<number[]> {
  return enqueueEmbed(async () => {
    const pixels = await preprocessClipImage(buffer);
    const ort = await loadOrt();
    const session = await getSession();
    const input = Float32Array.from(pixels);
    const tensor = new ort.Tensor("float32", input, [1, 3, SIZE, SIZE]);
    const result = await session.run({ pixel_values: tensor });
    const embeds = result.image_embeds;
    if (!embeds) {
      throw new Error("CLIP session did not return image_embeds");
    }
    const raw = embeds.data as Float32Array;
    if (raw.length !== VISUAL_SEARCH_DIM) {
      throw new Error(`Unexpected CLIP dim ${raw.length}`);
    }
    const data = new Float32Array(raw.length);
    data.set(raw);
    return l2Normalize(data);
  });
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < n; i++) dot += a[i] * b[i];
  return dot;
}

export function visualSearchModelId(): string {
  return VISUAL_SEARCH_MODEL_ID;
}
