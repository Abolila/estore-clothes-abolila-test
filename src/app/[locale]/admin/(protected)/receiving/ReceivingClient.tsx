'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
} from '@/components/admin/ui'
import { adminCopy, clothingTypeLabel, colorLabel } from '@/lib/admin-copy'

type CountStatus = {
  available: boolean
  mode: string
  reason: string
  imageAiConfigured: boolean
  countReady?: boolean
  typeReady?: boolean
  missing?: string[]
}

type Photo = {
  id: string
  url: string
  thumbnailUrl: string | null
  kind: string
  proposedQty: number | null
  proposedType: string | null
  proposedSource: string | null
  proposedNote: string | null
}

type Line = {
  id: string
  variantId: string | null
  skuHint: string | null
  productLabel: string | null
  invoiceQty: number | null
  proposedQty: number | null
  proposedType: string | null
  proposedSource: string | null
  confirmedQty: number | null
  discrepancy: number | null
  note: string | null
  sku: string | null
  size: string | null
  color: string | null
  stock: number | null
  product: string | null
}

type Invoice = {
  id: string
  supplierName: string
  invoiceNumber: string | null
  invoiceDate: string | null
  currency: string
  totalAmount: number | null
  notes: string | null
  status: string
  photos: Photo[]
  lines: Line[]
  createdAt: string
}

type VariantHit = {
  id: string
  sku: string
  size: string | null
  color: string | null
  stock: number
  product: string
}

export function ReceivingClient({ locale }: { locale: string }) {
  const copy = adminCopy(locale)
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [countStatus, setCountStatus] = useState<CountStatus | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    supplierName: '',
    invoiceNumber: '',
    invoiceDate: '',
    totalAmount: '',
    notes: '',
  })
  const [variantQ, setVariantQ] = useState('')
  const [variantHits, setVariantHits] = useState<VariantHit[]>([])
  const [draftLine, setDraftLine] = useState({
    variantId: '',
    invoiceQty: '',
    confirmedQty: '',
    note: '',
  })
  const cameraRef = useRef<HTMLInputElement>(null)
  const uploadRef = useRef<HTMLInputElement>(null)
  const countCameraRef = useRef<HTMLInputElement>(null)
  const countUploadRef = useRef<HTMLInputElement>(null)
  const [photoDraft, setPhotoDraft] = useState<Record<string, { qty: string; type: string }>>({})

  const statusLabel = (status: string) => {
    if (status === 'DRAFT') return copy.draft
    if (status === 'COUNTING') return copy.counting
    if (status === 'CONFIRMED') return copy.confirmedStatus
    if (status === 'COMMITTED') return copy.committed
    if (status === 'CANCELLED') return copy.cancelled
    return status
  }

  const statusVariant = (status: string): 'default' | 'warning' | 'destructive' | 'success' => {
    if (status === 'COMMITTED') return 'success'
    if (status === 'CONFIRMED') return 'default'
    if (status === 'CANCELLED') return 'destructive'
    if (status === 'COUNTING') return 'warning'
    return 'default'
  }

  const loadList = useCallback(async () => {
    const res = await fetch(`/api/admin/receiving?locale=${encodeURIComponent(locale)}`)
    if (!res.ok) {
      setMsg(copy.noInvoices)
      return
    }
    const data = await res.json()
    setInvoices(data.invoices || [])
    setCountStatus(data.countStatus || null)
  }, [locale, copy.noInvoices])

  const loadOne = useCallback(
    async (id: string) => {
      const res = await fetch(
        `/api/admin/receiving/${id}?locale=${encodeURIComponent(locale)}`
      )
      if (!res.ok) {
        setMsg(copy.noInvoices)
        return
      }
      const data = await res.json()
      setInvoice(data.invoice)
      setCountStatus(data.countStatus || null)
    },
    [locale, copy.noInvoices]
  )

  useEffect(() => {
    loadList()
  }, [loadList])

  useEffect(() => {
    if (selectedId) loadOne(selectedId)
    else setInvoice(null)
  }, [selectedId, loadOne])

  useEffect(() => {
    if (!variantQ.trim()) {
      setVariantHits([])
      return
    }
    const t = setTimeout(async () => {
      const res = await fetch(
        `/api/admin/inventory?q=${encodeURIComponent(variantQ)}&locale=${encodeURIComponent(locale)}`
      )
      if (res.ok) {
        const data = await res.json()
        setVariantHits((data.variants || []).slice(0, 8))
      }
    }, 250)
    return () => clearTimeout(t)
  }, [variantQ, locale])

  async function createInvoice() {
    if (!form.supplierName.trim()) {
      setMsg(copy.supplierName)
      return
    }
    setBusy(true)
    const res = await fetch('/api/admin/receiving', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplierName: form.supplierName.trim(),
        invoiceNumber: form.invoiceNumber.trim() || null,
        invoiceDate: form.invoiceDate
          ? new Date(form.invoiceDate).toISOString()
          : null,
        totalAmount: form.totalAmount ? Number(form.totalAmount) : null,
        notes: form.notes.trim() || null,
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setMsg(data.error || copy.createInvoice)
      return
    }
    setCreating(false)
    setForm({
      supplierName: '',
      invoiceNumber: '',
      invoiceDate: '',
      totalAmount: '',
      notes: '',
    })
    setSelectedId(data.invoice.id)
    await loadList()
    setMsg(copy.createInvoice)
  }

  async function uploadPhoto(file: File, kind: 'INVOICE' | 'COUNT') {
    if (!invoice) return
    setBusy(true)
    const body = new FormData()
    body.set('file', file)
    body.set('kind', kind)
    const res = await fetch(`/api/admin/receiving/${invoice.id}/photos`, {
      method: 'POST',
      body,
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setMsg(data.error || copy.uploadPhoto)
      return
    }
    setInvoice(data.invoice)
    setCountStatus(data.countStatus || null)
    if (data.photoProposal?.note) setMsg(data.photoProposal.note)
    await loadList()
  }

  async function savePhotoProposal(photoId: string) {
    if (!invoice) return
    const draft = photoDraft[photoId]
    if (!draft) return
    setBusy(true)
    const res = await fetch(`/api/admin/receiving/${invoice.id}/photos/${photoId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proposedQty: draft.qty === '' ? null : parseInt(draft.qty, 10),
        proposedType: draft.type.trim() || null,
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setMsg(data.error || copy.saveProposal)
      return
    }
    setInvoice(data.invoice)
    setMsg(copy.saveProposal)
  }

  async function addLine() {
    if (!invoice || !draftLine.variantId) {
      setMsg(copy.matchVariant)
      return
    }
    setBusy(true)
    const res = await fetch(`/api/admin/receiving/${invoice.id}/lines`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lines: [
          {
            variantId: draftLine.variantId,
            invoiceQty: draftLine.invoiceQty ? parseInt(draftLine.invoiceQty, 10) : null,
            confirmedQty: draftLine.confirmedQty
              ? parseInt(draftLine.confirmedQty, 10)
              : null,
            note: draftLine.note || null,
          },
        ],
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setMsg(data.error || copy.addLine)
      return
    }
    setInvoice(data.invoice)
    setDraftLine({ variantId: '', invoiceQty: '', confirmedQty: '', note: '' })
    setVariantQ('')
    setVariantHits([])
  }

  async function patchLine(lineId: string, patch: Record<string, unknown>) {
    if (!invoice) return
    setBusy(true)
    const res = await fetch(`/api/admin/receiving/${invoice.id}/lines/${lineId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setMsg(data.error || copy.apply)
      return
    }
    setInvoice(data.invoice)
  }

  async function propose() {
    if (!invoice) return
    setBusy(true)
    const res = await fetch(`/api/admin/receiving/${invoice.id}/propose`, {
      method: 'POST',
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setMsg(data.error || copy.proposeCounts)
      return
    }
    setInvoice(data.invoice)
    setCountStatus(data.countStatus || null)
    setMsg(data.note || copy.proposeCounts)
  }

  async function confirm() {
    if (!invoice) return
    setBusy(true)
    const res = await fetch(`/api/admin/receiving/${invoice.id}/confirm`, {
      method: 'POST',
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setMsg(data.error || copy.confirmCounts)
      return
    }
    setInvoice(data.invoice)
    await loadList()
    setMsg(copy.confirmCounts)
  }

  async function commit() {
    if (!invoice) return
    setBusy(true)
    const res = await fetch(`/api/admin/receiving/${invoice.id}/commit`, {
      method: 'POST',
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setMsg(data.error || copy.commitStock)
      return
    }
    setInvoice(data.invoice)
    await loadList()
    setMsg(copy.commitStock)
  }

  async function cancelInvoice() {
    if (!invoice) return
    setBusy(true)
    const res = await fetch(`/api/admin/receiving/${invoice.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'CANCELLED' }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setMsg(data.error || copy.cancelInvoice)
      return
    }
    setInvoice(data.invoice)
    await loadList()
  }

  const readOnly =
    invoice?.status === 'COMMITTED' || invoice?.status === 'CANCELLED'

  if (selectedId && invoice) {
    const invoicePhotos = invoice.photos.filter((p) => p.kind === 'INVOICE')
    const countPhotos = invoice.photos.filter((p) => p.kind === 'COUNT')

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedId(null)
              setMsg('')
            }}
          >
            {copy.backToList}
          </Button>
          <h1 className="text-xl font-bold sm:text-2xl">{invoice.supplierName}</h1>
          <Badge variant={statusVariant(invoice.status)}>
            {statusLabel(invoice.status)}
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground">{copy.receivingHint}</p>
        {countStatus ? (
          <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
            {countStatus.available ? copy.countReady : copy.countOffline}
            <span className="mt-1 block text-muted-foreground">{countStatus.reason}</span>
          </p>
        ) : null}
        {msg ? (
          <p role="status" className="text-sm text-muted-foreground">
            {msg}
          </p>
        ) : null}

        <Card>
          <CardContent className="space-y-2 p-4 text-sm">
            <p>
              <span className="text-muted-foreground">{copy.invoiceNumber}: </span>
              {invoice.invoiceNumber || '—'}
            </p>
            <p>
              <span className="text-muted-foreground">{copy.date}: </span>
              {invoice.invoiceDate
                ? new Date(invoice.invoiceDate).toLocaleDateString(locale)
                : '—'}
            </p>
            <p>
              <span className="text-muted-foreground">{copy.invoiceTotal}: </span>
              {invoice.totalAmount != null
                ? `${invoice.totalAmount} ${invoice.currency}`
                : '—'}
            </p>
            {invoice.notes ? <p className="whitespace-pre-wrap">{invoice.notes}</p> : null}
          </CardContent>
        </Card>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{copy.invoicePhotos}</h2>
          {!readOnly ? (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                type="button"
                disabled={busy}
                onClick={() => cameraRef.current?.click()}
              >
                {copy.takePhoto}
              </Button>
              <Button
                size="sm"
                variant="outline"
                type="button"
                disabled={busy}
                onClick={() => uploadRef.current?.click()}
              >
                {copy.uploadPhoto}
              </Button>
              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void uploadPhoto(file, 'INVOICE')
                  e.target.value = ''
                }}
              />
              <input
                ref={uploadRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void uploadPhoto(file, 'INVOICE')
                  e.target.value = ''
                }}
              />
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {invoicePhotos.map((p) => (
              <a
                key={p.id}
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className="overflow-hidden rounded-lg border border-border"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.thumbnailUrl || p.url}
                  alt=""
                  className="aspect-square w-full object-cover"
                />
              </a>
            ))}
            {invoicePhotos.length === 0 ? (
              <p className="col-span-full text-sm text-muted-foreground">—</p>
            ) : null}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{copy.countPhotos}</h2>
          {!readOnly ? (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                type="button"
                disabled={busy}
                onClick={() => countCameraRef.current?.click()}
              >
                {copy.takePhoto}
              </Button>
              <Button
                size="sm"
                variant="outline"
                type="button"
                disabled={busy}
                onClick={() => countUploadRef.current?.click()}
              >
                {copy.uploadPhoto}
              </Button>
            </div>
          ) : null}
          <input
            ref={countCameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void uploadPhoto(file, 'COUNT')
              e.target.value = ''
            }}
          />
          <input
            ref={countUploadRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void uploadPhoto(file, 'COUNT')
              e.target.value = ''
            }}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {countPhotos.map((p) => {
              const draft = photoDraft[p.id] || {
                qty: p.proposedQty == null ? '' : String(p.proposedQty),
                type: p.proposedType || '',
              }
              return (
                <Card key={p.id}>
                  <CardContent className="space-y-3 p-3">
                    <a href={p.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.thumbnailUrl || p.url}
                        alt=""
                        className="aspect-square w-full object-cover"
                      />
                    </a>
                    <p className="text-sm font-medium">{copy.photoProposal}</p>
                    <p className="text-sm text-muted-foreground">
                      {copy.proposedQty}: {p.proposedQty ?? '—'} · {copy.proposedType}:{' '}
                      {p.proposedType ? clothingTypeLabel(p.proposedType, locale) : '—'}
                    </p>
                    {p.proposedNote ? (
                      <p className="text-xs text-muted-foreground">
                        {copy.modelNote}: {p.proposedNote}
                      </p>
                    ) : null}
                    {!readOnly ? (
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="number"
                          min={0}
                          placeholder={copy.proposedQty}
                          value={draft.qty}
                          onChange={(e) =>
                            setPhotoDraft((d) => ({
                              ...d,
                              [p.id]: { ...draft, qty: e.target.value },
                            }))
                          }
                        />
                        <Input
                          placeholder={copy.proposedType}
                          value={draft.type}
                          onChange={(e) =>
                            setPhotoDraft((d) => ({
                              ...d,
                              [p.id]: { ...draft, type: e.target.value },
                            }))
                          }
                        />
                        <Button
                          size="sm"
                          className="col-span-2"
                          disabled={busy}
                          onClick={() => savePhotoProposal(p.id)}
                        >
                          {copy.saveProposal}
                        </Button>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{copy.receivingLines}</h2>
            {!readOnly ? (
              <Button size="sm" variant="outline" disabled={busy} onClick={propose}>
                {copy.proposeCounts}
              </Button>
            ) : null}
          </div>

          {!readOnly ? (
            <Card>
              <CardContent className="space-y-3 p-4">
                <Input
                  placeholder={copy.searchSkuProduct}
                  value={variantQ}
                  onChange={(e) => setVariantQ(e.target.value)}
                />
                {variantHits.length > 0 ? (
                  <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-border p-2 text-sm">
                    {variantHits.map((v) => (
                      <li key={v.id}>
                        <button
                          type="button"
                          className="flex w-full min-h-11 flex-col items-start rounded-md px-2 py-2 text-start hover:bg-muted"
                          onClick={() => {
                            setDraftLine((d) => ({ ...d, variantId: v.id }))
                            setVariantQ(`${v.sku} · ${v.product}`)
                            setVariantHits([])
                          }}
                        >
                          <span className="font-medium">{v.product}</span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {v.sku} · {[colorLabel(v.color, locale), v.size]
                              .filter(Boolean)
                              .join(' / ') || '—'}{' '}
                            · {copy.stock} {v.stock}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Input
                    type="number"
                    min={0}
                    placeholder={copy.invoiceQty}
                    value={draftLine.invoiceQty}
                    onChange={(e) =>
                      setDraftLine((d) => ({ ...d, invoiceQty: e.target.value }))
                    }
                  />
                  <Input
                    type="number"
                    min={0}
                    placeholder={copy.confirmedQty}
                    value={draftLine.confirmedQty}
                    onChange={(e) =>
                      setDraftLine((d) => ({ ...d, confirmedQty: e.target.value }))
                    }
                  />
                  <Input
                    className="col-span-2"
                    placeholder={copy.reason}
                    value={draftLine.note}
                    onChange={(e) =>
                      setDraftLine((d) => ({ ...d, note: e.target.value }))
                    }
                  />
                </div>
                <Button size="sm" disabled={busy || !draftLine.variantId} onClick={addLine}>
                  {copy.addLine}
                </Button>
              </CardContent>
            </Card>
          ) : null}

          <div className="space-y-3 md:hidden">
            {invoice.lines.map((line) => (
              <Card key={line.id}>
                <CardContent className="space-y-3 p-4">
                  <div>
                    <p className="font-medium break-words">{line.product || '—'}</p>
                    <p className="font-mono text-xs text-muted-foreground break-all">
                      {line.sku || line.skuHint || '—'}
                    </p>
                    <p className="text-sm">
                      {[colorLabel(line.color, locale), line.size]
                        .filter(Boolean)
                        .join(' / ') || '—'}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <label className="space-y-1">
                      <span className="text-muted-foreground">{copy.invoiceQty}</span>
                      <Input
                        type="number"
                        min={0}
                        disabled={readOnly || busy}
                        value={line.invoiceQty ?? ''}
                        onChange={(e) =>
                          patchLine(line.id, {
                            invoiceQty: e.target.value === '' ? null : parseInt(e.target.value, 10),
                          })
                        }
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-muted-foreground">{copy.proposedQty}</span>
                      <Input
                        type="number"
                        min={0}
                        disabled={readOnly || busy}
                        value={line.proposedQty ?? ''}
                        onChange={(e) =>
                          patchLine(line.id, {
                            proposedQty:
                              e.target.value === '' ? null : parseInt(e.target.value, 10),
                            proposedSource: 'MANUAL',
                          })
                        }
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-muted-foreground">{copy.confirmedQty}</span>
                      <Input
                        type="number"
                        min={0}
                        disabled={readOnly || busy}
                        value={line.confirmedQty ?? ''}
                        onChange={(e) =>
                          patchLine(line.id, {
                            confirmedQty:
                              e.target.value === '' ? null : parseInt(e.target.value, 10),
                          })
                        }
                      />
                    </label>
                  </div>
                    <p className="text-sm text-muted-foreground">
                    {copy.proposedType}: {line.proposedType ? clothingTypeLabel(line.proposedType, locale) : '—'}
                  </p>
                    <p className="text-sm text-muted-foreground">
                    {copy.discrepancy}:{' '}
                    {line.discrepancy == null ? '—' : line.discrepancy > 0 ? `+${line.discrepancy}` : line.discrepancy}
                  </p>
                </CardContent>
              </Card>
            ))}
            {invoice.lines.length === 0 ? (
              <p className="text-sm text-muted-foreground">{copy.noVariants}</p>
            ) : null}
          </div>

          <Card className="hidden md:block">
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="p-3 text-start">{copy.product}</th>
                    <th className="text-start">{copy.sku}</th>
                    <th className="text-start">{copy.invoiceQty}</th>
                    <th className="text-start">{copy.proposedQty}</th>
                    <th className="text-start">{copy.proposedType}</th>
                    <th className="text-start">{copy.confirmedQty}</th>
                    <th className="text-start">{copy.discrepancy}</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.lines.map((line) => (
                    <tr key={line.id} className="border-b">
                      <td className="p-3">{line.product || '—'}</td>
                      <td className="font-mono text-xs">{line.sku || '—'}</td>
                      <td className="p-2">
                        <Input
                          type="number"
                          className="w-20"
                          disabled={readOnly || busy}
                          value={line.invoiceQty ?? ''}
                          onChange={(e) =>
                            patchLine(line.id, {
                              invoiceQty:
                                e.target.value === '' ? null : parseInt(e.target.value, 10),
                            })
                          }
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          className="w-20"
                          disabled={readOnly || busy}
                          value={line.proposedQty ?? ''}
                          onChange={(e) =>
                            patchLine(line.id, {
                              proposedQty:
                                e.target.value === '' ? null : parseInt(e.target.value, 10),
                              proposedSource: 'MANUAL',
                            })
                          }
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          className="w-28"
                          disabled={readOnly || busy}
                          value={line.proposedType ?? ''}
                          onChange={(e) =>
                            patchLine(line.id, {
                              proposedType: e.target.value.trim() || null,
                              proposedSource: 'MANUAL',
                            })
                          }
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          className="w-20"
                          disabled={readOnly || busy}
                          value={line.confirmedQty ?? ''}
                          onChange={(e) =>
                            patchLine(line.id, {
                              confirmedQty:
                                e.target.value === '' ? null : parseInt(e.target.value, 10),
                            })
                          }
                        />
                      </td>
                      <td>
                        {line.discrepancy == null
                          ? '—'
                          : line.discrepancy > 0
                            ? `+${line.discrepancy}`
                            : line.discrepancy}
                      </td>
                    </tr>
                  ))}
                  {invoice.lines.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-muted-foreground">
                        {copy.noVariants}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>

        {!readOnly ? (
          <div className="flex flex-wrap gap-2 pb-8">
            <Button disabled={busy || invoice.status === 'CONFIRMED'} onClick={confirm}>
              {copy.confirmCounts}
            </Button>
            <Button
              disabled={busy || invoice.status !== 'CONFIRMED'}
              onClick={commit}
            >
              {copy.commitStock}
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={cancelInvoice}
            >
              {copy.cancelInvoice}
            </Button>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{copy.receiving}</h1>
        <Button size="sm" onClick={() => setCreating((v) => !v)}>
          {copy.newInvoice}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{copy.receivingHint}</p>
      {countStatus ? (
        <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
          {countStatus.available ? copy.countReady : copy.countOffline}
          <span className="mt-1 block text-muted-foreground">{countStatus.reason}</span>
        </p>
      ) : null}
      {msg ? (
        <p role="status" className="text-sm text-muted-foreground">
          {msg}
        </p>
      ) : null}

      {creating ? (
        <Card>
          <CardContent className="space-y-3 p-4">
            <Input
              placeholder={copy.supplierName}
              value={form.supplierName}
              onChange={(e) => setForm((f) => ({ ...f, supplierName: e.target.value }))}
            />
            <div className="grid gap-2 sm:grid-cols-3">
              <Input
                placeholder={copy.invoiceNumber}
                value={form.invoiceNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, invoiceNumber: e.target.value }))
                }
              />
              <Input
                type="date"
                value={form.invoiceDate}
                onChange={(e) => setForm((f) => ({ ...f, invoiceDate: e.target.value }))}
                aria-label={copy.date}
              />
              <Input
                type="number"
                min={0}
                step="0.01"
                placeholder={copy.invoiceTotal}
                value={form.totalAmount}
                onChange={(e) =>
                  setForm((f) => ({ ...f, totalAmount: e.target.value }))
                }
              />
            </div>
            <Input
              placeholder={copy.reason}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
            <Button disabled={busy} onClick={createInvoice}>
              {copy.createInvoice}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-3">
        {invoices.map((inv) => (
          <button
            key={inv.id}
            type="button"
            className="block w-full text-start"
            onClick={() => setSelectedId(inv.id)}
          >
            <Card className="transition-colors hover:bg-muted/40">
              <CardContent className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium break-words">{inv.supplierName}</p>
                  <p className="text-sm text-muted-foreground">
                    {inv.invoiceNumber || inv.id.slice(0, 8)} ·{' '}
                    {new Date(inv.createdAt).toLocaleDateString(locale)} ·{' '}
                    {inv.lines.length} {copy.receivingLines}
                  </p>
                </div>
                <Badge variant={statusVariant(inv.status)}>
                  {statusLabel(inv.status)}
                </Badge>
              </CardContent>
            </Card>
          </button>
        ))}
        {invoices.length === 0 ? (
          <p className="text-muted-foreground">{copy.noInvoices}</p>
        ) : null}
      </div>
    </div>
  )
}
