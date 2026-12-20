'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardContent, Select } from '@/components/admin/ui'
import { adminCopy } from '@/lib/admin-copy'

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
  const copy = adminCopy(locale)
  const [rows, setRows] = useState<AlertRow[]>([])
  const [status, setStatus] = useState('OPEN')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/stock-alerts${status ? `?status=${status}` : ''}`)
    if (res.ok) setRows((await res.json()).alerts)
    else setMsg(copy.noStockAlerts)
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
    setMsg(res.ok ? (next === 'NOTIFIED' ? copy.markNotified : copy.close) : copy.noStockAlerts)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{copy.stockAlerts}</h1>
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-44"
          placeholder={copy.allStatuses}
          options={['OPEN', 'NOTIFIED', 'CLOSED'].map((s) => ({
            value: s,
            label:
              locale === 'ar'
                ? ({ OPEN: 'مفتوح', NOTIFIED: 'تم الإبلاغ', CLOSED: 'مغلق' } as Record<string, string>)[s]
                : locale === 'he'
                  ? ({ OPEN: 'פתוח', NOTIFIED: 'עודכן', CLOSED: 'סגור' } as Record<string, string>)[s]
                  : s,
          }))}
        />
      </div>
      <p className="text-sm text-muted-foreground">
        {copy.stockAlertsHint}
      </p>
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      <Card>
        <CardContent className="space-y-3 p-4">
          {rows.length === 0 && <p className="text-muted-foreground">{copy.noStockAlerts}</p>}
          {rows.map((r) => {
            const name = productName(r, locale)
            const text = locale === 'ar'
              ? `مرحباً، ${name} مقاس ${r.size}${r.color ? ` / ${r.color}` : ''} متوفر مجدداً لدى أبوليلى.`
              : locale === 'he'
                ? `שלום, ${name} מידה ${r.size}${r.color ? ` / ${r.color}` : ''} זמין שוב אצל אבוליילי.`
                : `Hi, ${name} size ${r.size}${r.color ? ` / ${r.color}` : ''} is available again at AboLila.`
            return (
              <div key={r.id} className="flex flex-wrap items-center gap-3 border-b pb-3">
                <span className="font-medium">{name}</span>
                <span className="text-sm">{copy.size} {r.size}{r.color ? ` · ${r.color}` : ''}</span>
                <span className="font-mono text-sm">{r.phone}</span>
                <Badge variant="outline">{
                  locale === 'ar'
                    ? ({ OPEN: 'مفتوح', NOTIFIED: 'تم الإبلاغ', CLOSED: 'مغلق' } as Record<string, string>)[r.status] || r.status
                    : locale === 'he'
                      ? ({ OPEN: 'פתוח', NOTIFIED: 'עודכן', CLOSED: 'סגור' } as Record<string, string>)[r.status] || r.status
                      : r.status
                }</Badge>
                <a
                  href={whatsappHref(r.phone, text)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm underline underline-offset-2"
                >
                  WhatsApp
                </a>
                {r.status === 'OPEN' && (
                  <Button size="sm" onClick={() => mark(r.id, 'NOTIFIED')}>{copy.markNotified}</Button>
                )}
                {r.status !== 'CLOSED' && (
                  <Button size="sm" variant="outline" onClick={() => mark(r.id, 'CLOSED')}>{copy.close}</Button>
                )}
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
