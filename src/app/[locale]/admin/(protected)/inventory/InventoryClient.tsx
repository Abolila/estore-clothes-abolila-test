'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardContent, Input, Select } from '@/components/admin/ui'

type V = { id: string; sku: string; size: string | null; color: string | null; stock: number; product: string }
const LOW = 5

export function InventoryClient() {
  const [rows, setRows] = useState<V[]>([])
  const [q, setQ] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [delta, setDelta] = useState<Record<string, string>>({})
  const [reason, setReason] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/inventory?q=${encodeURIComponent(q)}${lowOnly ? `&low=${LOW}` : ''}`)
    if (res.ok) setRows((await res.json()).variants)
    else setMsg('Could not load inventory')
  }, [q, lowOnly])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])

  async function adjust(id: string) {
    const n = parseInt(delta[id] ?? '', 10)
    if (!n) { setMsg('Enter a non-zero quantity (negative to remove)'); return }
    const res = await fetch('/api/admin/inventory', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variantId: id, delta: n, reason: reason[id] || (n > 0 ? 'RESTOCK' : 'CORRECTION') }),
    })
    const j = await res.json().catch(() => ({}))
    setMsg(res.ok ? 'Stock updated' : j.error || 'Failed')
    if (res.ok) { setDelta({ ...delta, [id]: '' }); load() }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Inventory</h1>
      <div className="flex flex-wrap items-center gap-3">
        <Input placeholder="Search SKU or product" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} /> Low stock only (≤ {LOW})</label>
        {msg && <span role="status" className="text-sm text-muted-foreground">{msg}</span>}
      </div>
      <Card><CardContent className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-muted-foreground"><th className="p-3 text-start">Product</th><th className="text-start">SKU</th><th className="text-start">Variant</th><th className="text-start">Stock</th><th className="text-start">Adjust</th></tr></thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v.id} className="border-b">
                <td className="p-3">{v.product}</td><td className="font-mono text-xs">{v.sku}</td>
                <td>{[v.color, v.size].filter(Boolean).join(' / ') || '—'}</td>
                <td>{v.stock === 0 ? <Badge variant="destructive">Out</Badge> : v.stock <= LOW ? <Badge variant="warning">{v.stock}</Badge> : v.stock}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <Input type="number" className="w-20" placeholder="±" value={delta[v.id] ?? ''} onChange={(e) => setDelta({ ...delta, [v.id]: e.target.value })} aria-label={`Adjust ${v.sku}`} />
                    <Select className="w-32" value={reason[v.id] ?? ''} onChange={(e) => setReason({ ...reason, [v.id]: e.target.value })} placeholder="Reason"
                      options={['RESTOCK', 'CORRECTION', 'DAMAGED', 'RETURN'].map((r) => ({ value: r, label: r }))} />
                    <Button size="sm" onClick={() => adjust(v.id)}>Apply</Button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No variants found.</td></tr>}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}
