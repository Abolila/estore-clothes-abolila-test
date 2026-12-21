'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardContent, Input, Select } from '@/components/admin/ui'
import { adminCopy, colorLabel, fillCopy } from '@/lib/admin-copy'

type V = { id: string; sku: string; size: string | null; color: string | null; stock: number; product: string }
const LOW = 5

export function InventoryClient({ locale }: { locale: string }) {
  const copy = adminCopy(locale)
  const [rows, setRows] = useState<V[]>([])
  const [q, setQ] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [delta, setDelta] = useState<Record<string, string>>({})
  const [reason, setReason] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/inventory?q=${encodeURIComponent(q)}${lowOnly ? `&low=${LOW}` : ''}&locale=${encodeURIComponent(locale)}`)
    if (res.ok) setRows((await res.json()).variants)
    else setMsg(copy.noVariants)
  }, [q, lowOnly, copy.noVariants, locale])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])

  async function adjust(id: string) {
    const n = parseInt(delta[id] ?? '', 10)
    if (!n) { setMsg(copy.adjust); return }
    const res = await fetch('/api/admin/inventory', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variantId: id, delta: n, reason: reason[id] || (n > 0 ? 'RESTOCK' : 'CORRECTION') }),
    })
    const j = await res.json().catch(() => ({}))
    setMsg(res.ok ? copy.apply : j.error || copy.apply)
    if (res.ok) { setDelta({ ...delta, [id]: '' }); load() }
  }

  const reasonLabel = (r: string) =>
    r === 'RESTOCK' ? copy.restock : r === 'CORRECTION' ? copy.correction : r === 'DAMAGED' ? copy.damaged : copy.returnReason

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{copy.inventory}</h1>
      <div className="flex flex-wrap items-center gap-3">
        <Input placeholder={copy.searchSkuProduct} value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} /> {fillCopy(copy.lowStockOnly, { count: LOW })}</label>
        {msg && <span role="status" className="text-sm text-muted-foreground">{msg}</span>}
      </div>
      <div className="space-y-3 md:hidden">
        {rows.map((v) => (
          <Card key={v.id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium break-words">{v.product}</p>
                  <p className="font-mono text-xs text-muted-foreground break-all">{v.sku}</p>
                  <p className="text-sm">{[colorLabel(v.color, locale), v.size].filter(Boolean).join(' / ') || '—'}</p>
                </div>
                {v.stock === 0 ? <Badge variant="destructive">{copy.out}</Badge> : v.stock <= LOW ? <Badge variant="warning">{v.stock}</Badge> : <span>{v.stock}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input type="number" className="w-20" placeholder="±" value={delta[v.id] ?? ''} onChange={(e) => setDelta({ ...delta, [v.id]: e.target.value })} aria-label={`${copy.adjust} ${v.sku}`} />
                <Select className="min-w-[8rem] flex-1" value={reason[v.id] ?? ''} onChange={(e) => setReason({ ...reason, [v.id]: e.target.value })} placeholder={copy.reason}
                  options={['RESTOCK', 'CORRECTION', 'DAMAGED', 'RETURN'].map((r) => ({ value: r, label: reasonLabel(r) }))} />
                <Button size="sm" onClick={() => adjust(v.id)}>{copy.apply}</Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {rows.length === 0 && <p className="text-muted-foreground">{copy.noVariants}</p>}
      </div>
      <Card className="hidden md:block"><CardContent className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-muted-foreground"><th className="p-3 text-start">{copy.product}</th><th className="text-start">{copy.sku}</th><th className="text-start">{copy.variant}</th><th className="text-start">{copy.stock}</th><th className="text-start">{copy.adjust}</th></tr></thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v.id} className="border-b">
                <td className="p-3">{v.product}</td><td className="font-mono text-xs">{v.sku}</td>
                <td>{[colorLabel(v.color, locale), v.size].filter(Boolean).join(' / ') || '—'}</td>
                <td>{v.stock === 0 ? <Badge variant="destructive">{copy.out}</Badge> : v.stock <= LOW ? <Badge variant="warning">{v.stock}</Badge> : v.stock}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <Input type="number" className="w-20" placeholder="±" value={delta[v.id] ?? ''} onChange={(e) => setDelta({ ...delta, [v.id]: e.target.value })} aria-label={`${copy.adjust} ${v.sku}`} />
                    <Select className="w-32" value={reason[v.id] ?? ''} onChange={(e) => setReason({ ...reason, [v.id]: e.target.value })} placeholder={copy.reason}
                      options={['RESTOCK', 'CORRECTION', 'DAMAGED', 'RETURN'].map((r) => ({ value: r, label: reasonLabel(r) }))} />
                    <Button size="sm" onClick={() => adjust(v.id)}>{copy.apply}</Button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">{copy.noVariants}</td></tr>}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}
