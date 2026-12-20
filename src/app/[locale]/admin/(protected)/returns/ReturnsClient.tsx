'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardContent, Select } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'
import { adminCopy } from '@/lib/admin-copy'

type R = { id: string; status: string; reason: string; phone: string; createdAt: string; order: { orderNumber: string; customerName: string | null; total: number } }

export function ReturnsClient({ locale }: { locale: string }) {
  const copy = adminCopy(locale)
  const [rows, setRows] = useState<R[]>([])
  const [status, setStatus] = useState('')
  const [msg, setMsg] = useState('')
  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/returns${status ? `?status=${status}` : ''}`)
    if (res.ok) setRows((await res.json()).returns); else setMsg(copy.noReturns)
  }, [status])
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t) }, [load])

  async function act(id: string, s: 'APPROVED' | 'REJECTED' | 'COMPLETED') {
    const res = await fetch('/api/admin/returns', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: s }) })
    setMsg(res.ok ? (s === 'APPROVED' ? copy.approve : s === 'REJECTED' ? copy.reject : copy.restockReceived) : (await res.json().catch(() => ({}))).error || copy.noReturns)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{copy.returns}</h1>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-44" placeholder={copy.allStatuses}
          options={['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'].map((s) => ({
            value: s,
            label:
              locale === 'ar'
                ? ({ PENDING: 'قيد الانتظار', APPROVED: 'موافق عليه', REJECTED: 'مرفوض', COMPLETED: 'مكتمل' } as Record<string, string>)[s]
                : locale === 'he'
                  ? ({ PENDING: 'ממתין', APPROVED: 'אושר', REJECTED: 'נדחה', COMPLETED: 'הושלם' } as Record<string, string>)[s]
                  : s.charAt(0) + s.slice(1).toLowerCase(),
          }))} />
      </div>
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      <Card><CardContent className="space-y-3 p-4">
        {rows.length === 0 && <p className="text-muted-foreground">{copy.noReturns}</p>}
        {rows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center gap-3 border-b pb-3">
            <span className="font-mono text-sm">{r.order.orderNumber}</span>
            <span>{r.order.customerName ?? r.phone}</span>
            <span className="font-medium">{formatPrice(r.order.total, locale)}</span>
            <Badge variant="outline">{
              locale === 'ar'
                ? ({ PENDING: 'قيد الانتظار', APPROVED: 'موافق عليه', REJECTED: 'مرفوض', COMPLETED: 'مكتمل' } as Record<string, string>)[r.status] || r.status
                : locale === 'he'
                  ? ({ PENDING: 'ממתין', APPROVED: 'אושר', REJECTED: 'נדחה', COMPLETED: 'הושלם' } as Record<string, string>)[r.status] || r.status
                  : r.status
            }</Badge>
            <span className="min-w-[200px] flex-1 text-sm text-muted-foreground">{r.reason}</span>
            {r.status === 'PENDING' && (<>
              <Button size="sm" onClick={() => act(r.id, 'APPROVED')}>{copy.approve}</Button>
              <Button size="sm" variant="outline" onClick={() => act(r.id, 'REJECTED')}>{copy.reject}</Button>
            </>)}
            {r.status === 'APPROVED' && <Button size="sm" onClick={() => act(r.id, 'COMPLETED')}>{copy.restockReceived}</Button>}
          </div>
        ))}
      </CardContent></Card>
    </div>
  )
}
