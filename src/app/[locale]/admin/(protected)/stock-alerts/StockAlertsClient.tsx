'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardContent, Select } from '@/components/admin/ui'

type AlertRow = {
  id: string
  size: string
  color: string | null
  phone: string
  locale: string
  status: string
  createdAt: string
  product: { slug: string; translations: { locale: string; name: string }[] }
}

function productName(row: AlertRow, locale: string) {
  return (
    row.product.translations.find((t) => t.locale === locale)?.name ||
    row.product.translations[0]?.name ||
    row.product.slug
  )
}

function whatsappHref(phone: string, text: string) {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

export function StockAlertsClient({ locale }: { locale: string }) {
  const [rows, setRows] = useState<AlertRow[]>([])
  const [status, setStatus] = useState('OPEN')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/stock-alerts${status ? `?status=${status}` : ''}`)
    if (res.ok) setRows((await res.json()).alerts)
    else setMsg('Could not load stock alerts')
  }, [status])

  useEffect(() => {
    const t = setTimeout(load, 0)
    return () => clearTimeout(t)
  }, [load])

  async function mark(id: string, next: 'NOTIFIED' | 'CLOSED') {
    const res = await fetch('/api/admin/stock-alerts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: next }),
    })
    setMsg(res.ok ? `Marked ${next.toLowerCase()}` : 'Could not update alert')
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Stock alerts</h1>
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-44"
          placeholder="All statuses"
          options={['OPEN', 'NOTIFIED', 'CLOSED'].map((s) => ({ value: s, label: s }))}
        />
      </div>
      <p className="text-sm text-muted-foreground">
        Shoppers left a phone number for a sold-out size. Message them on WhatsApp when it returns — no paid SMS.
      </p>
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      <Card>
        <CardContent className="space-y-3 p-4">
          {rows.length === 0 && <p className="text-muted-foreground">No stock alerts.</p>}
          {rows.map((r) => {
            const name = productName(r, locale)
            const text = `Hi, ${name} size ${r.size}${r.color ? ` / ${r.color}` : ''} is available again at AboLila.`
            return (
              <div key={r.id} className="flex flex-wrap items-center gap-3 border-b pb-3">
                <span className="font-medium">{name}</span>
                <span className="text-sm">Size {r.size}{r.color ? ` · ${r.color}` : ''}</span>
                <span className="font-mono text-sm">{r.phone}</span>
                <Badge variant="outline">{r.status}</Badge>
                <a
                  href={whatsappHref(r.phone, text)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm underline underline-offset-2"
                >
                  WhatsApp
                </a>
                {r.status === 'OPEN' && (
                  <Button size="sm" onClick={() => mark(r.id, 'NOTIFIED')}>Mark notified</Button>
                )}
                {r.status !== 'CLOSED' && (
                  <Button size="sm" variant="outline" onClick={() => mark(r.id, 'CLOSED')}>Close</Button>
                )}
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
