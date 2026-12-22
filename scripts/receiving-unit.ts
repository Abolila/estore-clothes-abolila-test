/**
 * Unit checks for supplier receiving helpers.
 * Run: pnpm exec tsx scripts/receiving-unit.ts
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  buildStockCommitNote,
  canCommitInvoice,
  canConfirmLines,
  getCountProposalStatus,
  lineDiscrepancy,
  proposeLineQuantities,
} from '../src/lib/receiving'
import { tokenizeClipPrompt, clipTokenizerPresent } from '../src/lib/receiving-clip-tokenizer'
import {
  inspectLocalVisionFiles,
  missingLocalVisionPieces,
} from '../src/lib/receiving-vision'

const failures: string[] = []

function assert(name: string, cond: boolean) {
  if (!cond) failures.push(name)
}

assert('discrepancy short = confirmed - invoice', lineDiscrepancy({ invoiceQty: 10, proposedQty: 9, confirmedQty: 8 }) === -2)
assert('discrepancy null without confirm', lineDiscrepancy({ invoiceQty: 10, proposedQty: 10, confirmedQty: null }) === null)
assert('discrepancy null without invoice qty', lineDiscrepancy({ invoiceQty: null, proposedQty: 1, confirmedQty: 1 }) === null)

assert('confirm rejects empty lines', canConfirmLines([]).ok === false)
assert(
  'confirm rejects unmatched variant',
  canConfirmLines([{ variantId: null, confirmedQty: 1 }]).ok === false
)
assert(
  'confirm rejects missing qty',
  canConfirmLines([{ variantId: 'v1', confirmedQty: null }]).ok === false
)
assert(
  'confirm allows zero confirmed',
  canConfirmLines([{ variantId: 'v1', confirmedQty: 0 }]).ok === true
)

assert('commit only from CONFIRMED', canCommitInvoice('CONFIRMED').ok === true)
assert('commit blocks DRAFT', canCommitInvoice('DRAFT').ok === false)
assert('commit blocks COMMITTED', canCommitInvoice('COMMITTED').ok === false)
assert('commit blocks CANCELLED', canCommitInvoice('CANCELLED').ok === false)

const prevUrl = process.env.IMAGE_AI_URL
const prevService = process.env.IMAGE_AI_SERVICE_URL
const prevCount = process.env.IMAGE_AI_COUNT_URL
const prevDir = process.env.IMAGE_AI_MODELS_DIR
const emptyDir = mkdtempSync(join(tmpdir(), 'recv-models-'))

delete process.env.IMAGE_AI_URL
delete process.env.IMAGE_AI_SERVICE_URL
delete process.env.IMAGE_AI_COUNT_URL
process.env.IMAGE_AI_MODELS_DIR = emptyDir
const offline = getCountProposalStatus()
assert('offline when models missing and IMAGE_AI_URL unset', offline.available === false && offline.mode === 'offline_manual')
assert('offline lists missing local files', offline.missing.length >= 3)

process.env.IMAGE_AI_URL = 'http://example.invalid:8000'
const withAi = getCountProposalStatus()
assert('no fake count when AI url set without local models', withAi.available === false && withAi.mode === 'invoice_copy_only')

process.env.IMAGE_AI_COUNT_URL = 'http://example.invalid:9000/count'
const withCount = getCountProposalStatus()
assert('remote flag when IMAGE_AI_COUNT_URL set and local missing', withCount.available === true && withCount.mode === 'remote_model')

if (prevDir === undefined) delete process.env.IMAGE_AI_MODELS_DIR
else process.env.IMAGE_AI_MODELS_DIR = prevDir

if (prevUrl === undefined) delete process.env.IMAGE_AI_URL
else process.env.IMAGE_AI_URL = prevUrl
if (prevService === undefined) delete process.env.IMAGE_AI_SERVICE_URL
else process.env.IMAGE_AI_SERVICE_URL = prevService
if (prevCount === undefined) delete process.env.IMAGE_AI_COUNT_URL
else process.env.IMAGE_AI_COUNT_URL = prevCount

const live = getCountProposalStatus()
const files = inspectLocalVisionFiles()
if (files.clipVision && files.clipText && files.clipTokenizer && files.u2net) {
  assert('local models mark status available', live.available === true && live.mode === 'local_model')
  if (clipTokenizerPresent()) {
    const ids = tokenizeClipPrompt('a photo of a shirt')
    assert('CLIP tokenizer writes SOT', ids[0] === BigInt(49406))
    assert('CLIP tokenizer writes EOT somewhere', [...ids].includes(BigInt(49407)))
  }
} else {
  assert('missing pieces listed when files absent', missingLocalVisionPieces(files).length > 0)
}

const proposals = proposeLineQuantities([{ invoiceQty: 5 }, { invoiceQty: null }])
assert('propose copies invoice qty', proposals[0].proposedQty === 5 && proposals[0].proposedSource === 'INVOICE_COPY')
assert('propose skips empty invoice qty', proposals[1].proposedQty === null)

assert(
  'stock note includes invoice number',
  buildStockCommitNote('id1', 'INV-9').includes('INV-9')
)

if (failures.length) {
  console.error('receiving-unit FAIL', failures)
  process.exit(1)
}
console.log('receiving-unit: all checks passed')
