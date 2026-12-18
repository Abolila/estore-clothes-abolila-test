'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardContent, Select } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'

type R = { id: string; status: string; reason: string; phone: string; createdAt: string; order: { orderNumber: string; customerName: string | null; total: number } }

export function ReturnsClient({ locale }: { locale: string }) {
  const [rows, setRows] = useState<R[]>([])
  const [status, setStatus] = useState('')
  const [msg, setMsg] = useState('')
  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/returns${status ? `?status=${status}` : ''}`)
    if (res.ok) setRows((await res.json()).returns); else setMsg('Could not load returns')
  }, [status])
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t) }, [load])

  async function act(id: string, s: 'APPROVED' | 'REJECTED' | 'COMPLETED') {
    const res = await fetch('/api/admin/returns', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: s }) })
    setMsg(res.ok ? `Return ${s.toLowerCase()}` : (await res.json().catch(() => ({}))).error || 'Failed')
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Returns</h1>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-44" placeholder="All statuses"
          options={['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'].map((s) => ({ value: s, label: s }))} />
      </div>
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      <Card><CardContent className="space-y-3 p-4">
        {rows.length === 0 && <p className="text-muted-foreground">No return requests.</p>}
        {rows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center gap-3 border-b pb-3">
            <span className="font-mono text-sm">{r.order.orderNumber}</span>
            <span>{r.order.customerName ?? r.phone}</span>
            <span className="font-medium">{formatPrice(r.order.total, locale)}</span>
            <Badge variant="outline">{r.status}</Badge>
            <span className="min-w-[200px] flex-1 text-sm text-muted-foreground">{r.reason}</span>
            {r.status === 'PENDING' && (<>
              <Button size="sm" onClick={() => act(r.id, 'APPROVED')}>Approve</Button>
              <Button size="sm" variant="outline" onClick={() => act(r.id, 'REJECTED')}>Reject</Button>
            </>)}
            {r.status === 'APPROVED' && <Button size="sm" onClick={() => act(r.id, 'COMPLETED')}>Item received → restock</Button>}
          </div>
        ))}
      </CardContent></Card>
    </div>
  )
}
