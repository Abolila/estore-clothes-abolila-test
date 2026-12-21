/**
 * Supplier invoice receiving helpers.
 * Stock commits only after staff confirm actual counts.
 * Auto-count stays honest when no local counting model is configured.
 */

export type ReceivingStatus =
  | 'DRAFT'
  | 'COUNTING'
  | 'CONFIRMED'
  | 'COMMITTED'
  | 'CANCELLED'

export type ProposeSource = 'INVOICE_COPY' | 'OFFLINE_MODEL' | 'MANUAL'

export type ReceivingLineInput = {
  variantId?: string | null
  skuHint?: string | null
  productLabel?: string | null
  invoiceQty?: number | null
  proposedQty?: number | null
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

/**
 * Honest count-proposal status.
 * No counting model ships with the current image-ai stack (CLIP/enhance only).
 * When IMAGE_AI_URL is unset, stay offline — never invent keys or fake counts.
 */
export function getCountProposalStatus(): {
  available: boolean
  mode: 'offline_manual' | 'invoice_copy_only' | 'model'
  reason: string
  imageAiConfigured: boolean
} {
  // Do not use getImageAiBaseUrl() — it falls back to localhost in non-prod and would lie.
  const imageAiConfigured = Boolean(
    (process.env.IMAGE_AI_URL || process.env.IMAGE_AI_SERVICE_URL || '').trim()
  )
  // Future hook: dedicated local count / OCR service (not part of CLIP/enhance stack).
  const countModelUrl = process.env.IMAGE_AI_COUNT_URL?.trim()
  if (countModelUrl) {
    return {
      available: true,
      mode: 'model',
      reason: 'Local count model URL is configured',
      imageAiConfigured,
    }
  }
  if (!imageAiConfigured) {
    return {
      available: false,
      mode: 'offline_manual',
      reason:
        'IMAGE_AI_URL is not set and no counting model is available. Use invoice photos + manual confirmed counts.',
      imageAiConfigured: false,
    }
  }
  return {
    available: false,
    mode: 'invoice_copy_only',
    reason:
      'IMAGE_AI_URL is set for product photos, but no clothing-count / OCR model is installed. Staff must enter and confirm counts manually.',
    imageAiConfigured: true,
  }
}

/** Propose draft quantities without claiming vision AI when unavailable. */
export function proposeLineQuantities(
  lines: Array<{ invoiceQty?: number | null; proposedQty?: number | null }>
): Array<{ proposedQty: number | null; proposedSource: ProposeSource | null }> {
  const status = getCountProposalStatus()
  if (status.mode === 'model') {
    // Hook for a future offline count model — until wired, fall through to invoice copy.
  }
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
