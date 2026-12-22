/**
 * Local CLIP BPE tokenizer (OpenAI CLIP / ViT-B/32).
 * Loads vocab + merges from disk only — never downloads at request time.
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { visualSearchModelsDir } from '@/lib/visual-search/paths'

const SOT = 49406
const EOT = 49407
const CONTEXT = 77

type TokenizerData = {
  vocab: Record<string, number>
  ranks: Map<string, number>
  bytesToUnicode: Map<number, string>
}

let cached: TokenizerData | null = null

export function clipTokenizerVocabPath(): string {
  return path.join(/* turbopackIgnore: true */ visualSearchModelsDir(), 'clip-vocab.json')
}

export function clipTokenizerMergesPath(): string {
  return path.join(/* turbopackIgnore: true */ visualSearchModelsDir(), 'clip-merges.txt')
}

export function clipTokenizerPresent(): boolean {
  return existsSync(clipTokenizerVocabPath()) && existsSync(clipTokenizerMergesPath())
}

function bytesToUnicodeMap(): Map<number, string> {
  const bs = [...Array(256).keys()].filter(
    (b) => (b >= 33 && b <= 126) || (b >= 161 && b <= 172) || (b >= 174 && b <= 255)
  )
  const cs = bs.slice()
  let n = 0
  for (let b = 0; b < 256; b++) {
    if (!bs.includes(b)) {
      bs.push(b)
      cs.push(256 + n)
      n += 1
    }
  }
  const map = new Map<number, string>()
  bs.forEach((b, i) => map.set(b, String.fromCodePoint(cs[i])))
  return map
}

function loadTokenizer(): TokenizerData {
  if (cached) return cached
  if (!clipTokenizerPresent()) {
    throw new Error(
      'CLIP tokenizer files missing. Run pnpm image-ai:models during setup — not at query time.'
    )
  }
  const vocab = JSON.parse(readFileSync(clipTokenizerVocabPath(), 'utf8')) as Record<string, number>
  const merges = readFileSync(clipTokenizerMergesPath(), 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(' '))
  const ranks = new Map(merges.map((pair, i) => [pair.join(' '), i]))
  cached = { vocab, ranks, bytesToUnicode: bytesToUnicodeMap() }
  return cached
}

function bpe(token: string, ranks: Map<string, number>): string[] {
  let word = token.split('')
  if (word.length === 0) return [token]
  word[word.length - 1] = `${word[word.length - 1]}</w>`
  while (true) {
    if (word.length < 2) break
    let best: [string, string] | null = null
    let bestRank = Infinity
    for (let i = 0; i < word.length - 1; i++) {
      const rank = ranks.get(`${word[i]} ${word[i + 1]}`)
      if (rank != null && rank < bestRank) {
        bestRank = rank
        best = [word[i], word[i + 1]]
      }
    }
    if (!best) break
    const [first, second] = best
    const next: string[] = []
    let i = 0
    while (i < word.length) {
      const j = word.indexOf(first, i)
      if (j === -1) {
        next.push(...word.slice(i))
        break
      }
      next.push(...word.slice(i, j))
      i = j
      if (word[i] === first && i < word.length - 1 && word[i + 1] === second) {
        next.push(first + second)
        i += 2
      } else {
        next.push(word[i])
        i += 1
      }
    }
    word = next
  }
  return word
}

/** Encode English prompt to CLIP int64 ids, padded/truncated to 77. */
export function tokenizeClipPrompt(text: string): BigInt64Array {
  const { vocab, ranks, bytesToUnicode } = loadTokenizer()
  const cleaned = text.toLowerCase().replace(/\s+/g, ' ').trim()
  const pieces = cleaned.match(/[a-z]+|[0-9]+|[^\sa-z0-9]+/g) || []
  const ids: number[] = [SOT]
  for (const tok of pieces) {
    const encoded = [...Buffer.from(tok, 'utf8')]
      .map((b) => bytesToUnicode.get(b) || '')
      .join('')
    for (const piece of bpe(encoded, ranks)) {
      const id = vocab[piece]
      if (id == null) {
        throw new Error(`CLIP vocab missing piece for token ${tok}`)
      }
      ids.push(id)
    }
  }
  ids.push(EOT)
  const out = new BigInt64Array(CONTEXT)
  for (let i = 0; i < Math.min(CONTEXT, ids.length); i++) out[i] = BigInt(ids[i])
  return out
}
