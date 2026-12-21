/**
 * Supplier invoice receiving helpers.
 * Stock commits only after staff confirm actual counts.
 * Auto-count stays honest when no local counting model is installed.
 */

import {
  inspectLocalVisionFiles,
  localCountModelReady,
  localTypeModelReady,
  missingLocalVisionPieces,
} from '@/lib/receiving-vision'

export type ReceivingStatus =
  | 'DRAFT'
  | 'COUNTING'
  | 'CONFIRMED'
  | 'COMMITTED'
  | 'CANCELLED'

export type ProposeSource =
  | 'INVOICE_COPY'
  | 'OFFLINE_MODEL'
  | 'MANUAL'
  | 'CLIP_TYPE'
  | 'U2NET_COUNT'
  | 'CLIP_TYPE+U2NET_COUNT'
  | 'REMOTE_COUNT'

export type ReceivingLineInput = {
  variantId?: string | null
  skuHint?: string | null
  productLabel?: string | null
  invoiceQty?: number | null
  proposedQty?: number | null
  proposedType?: string | null
  proposedSource?: string | null
  confirmedQty?: number | null
  note?: string | null
  sortOrder?: number
}

export type ReceivingLineAudit = {
  invoiceQty: number | null
  proposedQty: number | null
  confirmedQty: number | null
}

/** Discrepancy = confirmed − invoice (null when either side missing). */
export function lineDiscrepancy(line: ReceivingLineAudit): number | null {
  if (line.confirmedQty == null || line.invoiceQty == null) return null
  return line.confirmedQty - line.invoiceQty
}

export function canConfirmLines(
  lines: Array<{ variantId?: string | null; confirmedQty?: number | null }>
): { ok: true } | { ok: false; error: string } {
  if (lines.length === 0) {
    return { ok: false, error: 'Add at least one receiving line before confirming' }
  }
  for (const line of lines) {
    if (!line.variantId) {
      return { ok: false, error: 'Every line must be matched to a catalog variant before confirming' }
    }
    if (line.confirmedQty == null || !Number.isInteger(line.confirmedQty) || line.confirmedQty < 0) {
      return { ok: false, error: 'Every line needs a confirmed non-negative integer quantity' }
    }
  }
  return { ok: true }
}

export function canCommitInvoice(status: ReceivingStatus): { ok: true } | { ok: false; error: string } {
  if (status === 'COMMITTED') {
    return { ok: false, error: 'Invoice already committed to stock' }
  }
  if (status === 'CANCELLED') {
    return { ok: false, error: 'Cancelled invoice cannot be committed' }
  }
  if (status !== 'CONFIRMED') {
    return { ok: false, error: 'Confirm actual counts before committing stock' }
  }
  return { ok: true }
}

export type CountProposalStatus = {
  available: boolean
  mode: 'offline_manual' | 'invoice_copy_only' | 'local_model' | 'remote_model'
  reason: string
  imageAiConfigured: boolean
  countReady: boolean
  typeReady: boolean
  missing: string[]
}

/**
 * Honest count/type status.
 * Local CLIP + U²-Net can run without IMAGE_AI_URL.
 * IMAGE_AI_COUNT_URL is an optional remote hook — never invented.
 */
export function getCountProposalStatus(): CountProposalStatus {
  const imageAiConfigured = Boolean(
    (process.env.IMAGE_AI_URL || process.env.IMAGE_AI_SERVICE_URL || '').trim()
  )
  const files = inspectLocalVisionFiles()
  const countReady = localCountModelReady(files)
  const typeReady = localTypeModelReady(files)
  const missing = missingLocalVisionPieces(files)
  const countModelUrl = process.env.IMAGE_AI_COUNT_URL?.trim()

  if (countReady || typeReady) {
    const parts = [
      typeReady ? 'CLIP clothing type' : null,
      countReady ? 'U²-Net approximate quantity' : null,
    ].filter(Boolean)
    return {
      available: true,
      mode: 'local_model',
      reason: `Local model ready: ${parts.join(' + ')}. Staff must still confirm actual counts.${
        missing.length ? ` Still missing: ${missing.join('; ')}.` : ''
      }`,
      imageAiConfigured,
      countReady,
      typeReady,
      missing,
    }
  }

  if (countModelUrl) {
    return {
      available: true,
      mode: 'remote_model',
      reason: 'IMAGE_AI_COUNT_URL is set. Local CLIP/U²-Net files are missing.',
      imageAiConfigured,
      countReady: false,
      typeReady: false,
      missing,
    }
  }

  if (!imageAiConfigured) {
    return {
      available: false,
      mode: 'offline_manual',
      reason: `IMAGE_AI_URL is not set and local count/type models are missing. Missing: ${missing.join('; ')}. Use photos + manual confirmed counts. Setup: pnpm image-ai:models -- --all`,
      imageAiConfigured: false,
      countReady: false,
      typeReady: false,
      missing,
    }
  }

  return {
    available: false,
    mode: 'invoice_copy_only',
    reason: `IMAGE_AI_URL is set for product photos, but no clothing-count / type model is installed. Missing: ${missing.join('; ')}. Staff must enter and confirm counts manually.`,
    imageAiConfigured: true,
    countReady: false,
    typeReady: false,
    missing,
  }
}

/** Propose draft quantities without claiming vision AI when unavailable. */
export function proposeLineQuantities(
  lines: Array<{ invoiceQty?: number | null; proposedQty?: number | null }>
): Array<{ proposedQty: number | null; proposedSource: ProposeSource | null }> {
  return lines.map((line) => {
    if (line.invoiceQty != null && Number.isInteger(line.invoiceQty) && line.invoiceQty >= 0) {
      return { proposedQty: line.invoiceQty, proposedSource: 'INVOICE_COPY' as const }
    }
    return { proposedQty: line.proposedQty ?? null, proposedSource: null }
  })
}

export function buildStockCommitNote(invoiceId: string, invoiceNumber?: string | null): string {
  const label = invoiceNumber?.trim() || invoiceId
  return `Supplier receiving ${label}`
}
