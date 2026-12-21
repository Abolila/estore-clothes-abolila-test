/**
 * Local receiving vision: CLIP zero-shot clothing type + U²-Net blob count.
 * Runs on CPU via onnxruntime-node. Never downloads weights at request time.
 * Never invents a quantity or type when a model did not produce one.
 */
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import {
  cosineSimilarity,
  embedImageBuffer,
  visualSearchModelPresent,
} from '@/lib/visual-search/clip'
import { resolvePublicImagePath, visualSearchModelsDir } from '@/lib/visual-search/paths'
import {
  clipTokenizerPresent,
  tokenizeClipPrompt,
} from '@/lib/receiving-clip-tokenizer'

export const CLOTHING_TYPE_PROMPTS = [
  { key: 't-shirt', prompt: 'a photo of a t-shirt' },
  { key: 'shirt', prompt: 'a photo of a button-up shirt' },
  { key: 'hoodie', prompt: 'a photo of a hoodie' },
  { key: 'sweater', prompt: 'a photo of a sweater' },
  { key: 'jacket', prompt: 'a photo of a jacket' },
  { key: 'jeans', prompt: 'a photo of jeans' },
  { key: 'trousers', prompt: 'a photo of trousers' },
  { key: 'shorts', prompt: 'a photo of shorts' },
  { key: 'dress', prompt: 'a photo of a dress' },
  { key: 'skirt', prompt: 'a photo of a skirt' },
  { key: 'shoes', prompt: 'a photo of shoes' },
  { key: 'boots', prompt: 'a photo of boots' },
  { key: 'sandals', prompt: 'a photo of sandals' },
  { key: 'bag', prompt: 'a photo of a handbag' },
] as const

export type ClothingTypeKey = (typeof CLOTHING_TYPE_PROMPTS)[number]['key']

export type LocalVisionFiles = {
  clipVision: boolean
  clipText: boolean
  clipTokenizer: boolean
  u2net: boolean
}

export type PhotoProposal = {
  ran: boolean
  proposedQty: number | null
  proposedType: string | null
  typeScore: number | null
  proposedSource: string | null
  note: string
  missing: string[]
}

type OrtModule = typeof import('onnxruntime-node')
type Session = import('onnxruntime-node').InferenceSession

const U2NET_SIZE = 320
const MIN_BLOB_FRACTION = 0.01

let textSessionPromise: Promise<Session> | null = null
let u2netSessionPromise: Promise<Session> | null = null
let textEmbedCache: Array<{ key: string; vector: number[] }> | null = null
let visionQueue: Promise<unknown> = Promise.resolve()

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = visionQueue.then(task, task)
  visionQueue = run.then(
    () => undefined,
    () => undefined
  )
  return run
}

export function clipTextModelPath(): string {
  return path.join(/* turbopackIgnore: true */ visualSearchModelsDir(), 'clip-vit-b32-text.onnx')
}

export function u2netModelPath(): string {
  return path.join(/* turbopackIgnore: true */ visualSearchModelsDir(), 'u2net.onnx')
}

export function inspectLocalVisionFiles(): LocalVisionFiles {
  return {
    clipVision: visualSearchModelPresent(),
    clipText: existsSync(clipTextModelPath()),
    clipTokenizer: clipTokenizerPresent(),
    u2net: existsSync(u2netModelPath()),
  }
}

export function localTypeModelReady(files = inspectLocalVisionFiles()): boolean {
  return files.clipVision && files.clipText && files.clipTokenizer
}

export function localCountModelReady(files = inspectLocalVisionFiles()): boolean {
  return files.u2net
}

export function missingLocalVisionPieces(files = inspectLocalVisionFiles()): string[] {
  const missing: string[] = []
  if (!files.clipVision) missing.push('clip-vit-b32-vision.onnx (CLIP vision — clothing type)')
  if (!files.clipText) missing.push('clip-vit-b32-text.onnx (CLIP text — clothing type)')
  if (!files.clipTokenizer) missing.push('clip-vocab.json + clip-merges.txt (CLIP tokenizer)')
  if (!files.u2net) missing.push('u2net.onnx (U²-Net foreground blobs — approximate quantity)')
  return missing
}

async function loadOrt(): Promise<OrtModule> {
  return import('onnxruntime-node')
}

async function getTextSession(): Promise<Session> {
  if (!textSessionPromise) {
    textSessionPromise = (async () => {
      const modelPath = clipTextModelPath()
      if (!existsSync(modelPath)) {
        throw new Error(`CLIP text weights missing at ${modelPath}`)
      }
      const ort = await loadOrt()
      return ort.InferenceSession.create(modelPath, {
        intraOpNumThreads: 1,
        interOpNumThreads: 1,
        executionMode: 'sequential',
      })
    })().catch((err) => {
      textSessionPromise = null
      throw err
    })
  }
  return textSessionPromise
}

async function getU2netSession(): Promise<Session> {
  if (!u2netSessionPromise) {
    u2netSessionPromise = (async () => {
      const modelPath = u2netModelPath()
      if (!existsSync(modelPath)) {
        throw new Error(`U²-Net weights missing at ${modelPath}`)
      }
      const ort = await loadOrt()
      return ort.InferenceSession.create(modelPath, {
        intraOpNumThreads: 1,
        interOpNumThreads: 1,
        executionMode: 'sequential',
      })
    })().catch((err) => {
      u2netSessionPromise = null
      throw err
    })
  }
  return u2netSessionPromise
}

function l2Normalize(values: Float32Array | number[]): number[] {
  let sum = 0
  for (let i = 0; i < values.length; i++) sum += values[i] * values[i]
  const norm = Math.sqrt(sum)
  const out = new Array<number>(values.length)
  if (norm <= 1e-12) {
    for (let i = 0; i < values.length; i++) out[i] = values[i]
    return out
  }
  for (let i = 0; i < values.length; i++) out[i] = values[i] / norm
  return out
}

async function embedClipText(prompt: string): Promise<number[]> {
  const ids = tokenizeClipPrompt(prompt)
  const ort = await loadOrt()
  const session = await getTextSession()
  const result = await session.run({
    input_ids: new ort.Tensor('int64', ids, [1, 77]),
  })
  const embeds = result.text_embeds
  if (!embeds) throw new Error('CLIP text session did not return text_embeds')
  return l2Normalize(embeds.data as Float32Array)
}

async function clothingTypeEmbeds(): Promise<Array<{ key: string; vector: number[] }>> {
  if (textEmbedCache) return textEmbedCache
  const rows: Array<{ key: string; vector: number[] }> = []
  for (const item of CLOTHING_TYPE_PROMPTS) {
    rows.push({ key: item.key, vector: await embedClipText(item.prompt) })
  }
  textEmbedCache = rows
  return rows
}

async function classifyClothingType(
  buffer: Buffer
): Promise<{ type: string; score: number } | null> {
  const image = await embedImageBuffer(buffer)
  const labels = await clothingTypeEmbeds()
  let bestKey: string | null = null
  let bestScore = -Infinity
  for (const row of labels) {
    const score = cosineSimilarity(image, row.vector)
    if (score > bestScore) {
      bestScore = score
      bestKey = row.key
    }
  }
  if (!bestKey || !Number.isFinite(bestScore)) return null
  return { type: bestKey, score: bestScore }
}

async function countForegroundBlobs(buffer: Buffer): Promise<number> {
  const { data, info } = await sharp(buffer, { failOn: 'none', animated: false })
    .rotate()
    .resize(U2NET_SIZE, U2NET_SIZE, { fit: 'fill' })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true })

  const input = new Float32Array(3 * U2NET_SIZE * U2NET_SIZE)
  const mean = [0.485, 0.456, 0.406]
  const std = [0.229, 0.224, 0.225]
  for (let y = 0; y < U2NET_SIZE; y++) {
    for (let x = 0; x < U2NET_SIZE; x++) {
      const i = (y * U2NET_SIZE + x) * info.channels
      for (let c = 0; c < 3; c++) {
        input[c * U2NET_SIZE * U2NET_SIZE + y * U2NET_SIZE + x] =
          (data[i + c] / 255 - mean[c]) / std[c]
      }
    }
  }

  const ort = await loadOrt()
  const session = await getU2netSession()
  const result = await session.run({
    'input.1': new ort.Tensor('float32', input, [1, 3, U2NET_SIZE, U2NET_SIZE]),
  })
  const first = result[session.outputNames[0]]
  if (!first) throw new Error('U²-Net session returned no mask')
  const mask = first.data as Float32Array

  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] < min) min = mask[i]
    if (mask[i] > max) max = mask[i]
  }
  const span = max - min || 1
  const bin = new Uint8Array(U2NET_SIZE * U2NET_SIZE)
  for (let i = 0; i < bin.length; i++) {
    if ((mask[i] - min) / span >= 0.5) bin[i] = 1
  }

  const seen = new Uint8Array(bin.length)
  const minArea = Math.round(U2NET_SIZE * U2NET_SIZE * MIN_BLOB_FRACTION)
  let kept = 0
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
  for (let i = 0; i < bin.length; i++) {
    if (!bin[i] || seen[i]) continue
    let area = 0
    const stack = [i]
    seen[i] = 1
    while (stack.length) {
      const cur = stack.pop()!
      area += 1
      const x = cur % U2NET_SIZE
      const y = (cur / U2NET_SIZE) | 0
      for (const [dx, dy] of dirs) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= U2NET_SIZE || ny >= U2NET_SIZE) continue
        const ni = ny * U2NET_SIZE + nx
        if (bin[ni] && !seen[ni]) {
          seen[ni] = 1
          stack.push(ni)
        }
      }
    }
    if (area >= minArea) kept += 1
  }
  return kept
}

async function tryRemoteCount(buffer: Buffer): Promise<PhotoProposal | null> {
  const url = process.env.IMAGE_AI_COUNT_URL?.trim()
  if (!url) return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const form = new FormData()
    form.set('file', new Blob([new Uint8Array(buffer)]), 'count.jpg')
    const res = await fetch(url, { method: 'POST', body: form, signal: controller.signal })
    if (!res.ok) {
      return {
        ran: false,
        proposedQty: null,
        proposedType: null,
        typeScore: null,
        proposedSource: null,
        note: `IMAGE_AI_COUNT_URL returned HTTP ${res.status}. No quantity or type was invented.`,
        missing: [],
      }
    }
    const json = (await res.json()) as {
      quantity?: unknown
      clothingType?: unknown
      proposedQty?: unknown
      proposedType?: unknown
    }
    const qtyRaw = json.quantity ?? json.proposedQty
    const typeRaw = json.clothingType ?? json.proposedType
    const qty =
      typeof qtyRaw === 'number' && Number.isInteger(qtyRaw) && qtyRaw >= 0 ? qtyRaw : null
    const type = typeof typeRaw === 'string' && typeRaw.trim() ? typeRaw.trim().slice(0, 80) : null
    if (qty == null && type == null) {
      return {
        ran: true,
        proposedQty: null,
        proposedType: null,
        typeScore: null,
        proposedSource: 'REMOTE_COUNT',
        note: 'IMAGE_AI_COUNT_URL responded without a usable quantity or clothing type.',
        missing: [],
      }
    }
    return {
      ran: true,
      proposedQty: qty,
      proposedType: type,
      typeScore: null,
      proposedSource: 'REMOTE_COUNT',
      note: 'Proposed from IMAGE_AI_COUNT_URL. Staff must still confirm the actual count.',
      missing: [],
    }
  } catch (err) {
    return {
      ran: false,
      proposedQty: null,
      proposedType: null,
      typeScore: null,
      proposedSource: null,
      note: `IMAGE_AI_COUNT_URL could not be reached (${err instanceof Error ? err.message : 'error'}). Falling back to local models if present.`,
      missing: [],
    }
  } finally {
    clearTimeout(timer)
  }
}

/** Run local (or optional remote) proposal. Never invents model output. */
export async function proposeFromGoodsPhoto(buffer: Buffer): Promise<PhotoProposal> {
  return enqueue(async () => {
    const remote = await tryRemoteCount(buffer)
    if (remote?.ran) return remote

    const files = inspectLocalVisionFiles()
    const missing = missingLocalVisionPieces(files)
    const canType = localTypeModelReady(files)
    const canCount = localCountModelReady(files)

    if (!canType && !canCount) {
      return {
        ran: false,
        proposedQty: null,
        proposedType: null,
        typeScore: null,
        proposedSource: null,
        note:
          remote?.note ||
          `No local count/type model is installed. Missing: ${missing.join('; ')}. Download with pnpm image-ai:models -- --all at setup. Staff must enter counts manually.`,
        missing,
      }
    }

    let proposedType: string | null = null
    let typeScore: number | null = null
    let proposedQty: number | null = null
    const notes: string[] = []

    if (canType) {
      try {
        const classified = await classifyClothingType(buffer)
        if (classified) {
          proposedType = classified.type
          typeScore = classified.score
          notes.push(`CLIP type ${classified.type} (score ${classified.score.toFixed(3)})`)
        }
      } catch (err) {
        notes.push(
          `CLIP type failed: ${err instanceof Error ? err.message : 'error'}. Type left empty.`
        )
      }
    } else {
      notes.push('CLIP type model incomplete — clothing type not proposed.')
    }

    if (canCount) {
      try {
        proposedQty = await countForegroundBlobs(buffer)
        notes.push(
          `U²-Net counted ${proposedQty} separated foreground item(s). Approximate only; stacked or overlapping goods need a staff count.`
        )
      } catch (err) {
        notes.push(
          `U²-Net count failed: ${err instanceof Error ? err.message : 'error'}. Quantity left empty.`
        )
      }
    } else {
      notes.push('u2net.onnx missing — approximate quantity not proposed.')
    }

    const sources = [
      proposedType ? 'CLIP_TYPE' : null,
      proposedQty != null ? 'U2NET_COUNT' : null,
    ].filter(Boolean)

    return {
      ran: sources.length > 0,
      proposedQty,
      proposedType,
      typeScore,
      proposedSource: sources.join('+') || null,
      note: notes.join(' '),
      missing: missing.filter((item) => {
        if (canType && item.startsWith('clip-')) return false
        if (canCount && item.startsWith('u2net')) return false
        return true
      }),
    }
  })
}

export async function readPublicUpload(url: string): Promise<Buffer | null> {
  const filePath = resolvePublicImagePath(url)
  if (!filePath || !existsSync(filePath)) return null
  return readFile(filePath)
}
