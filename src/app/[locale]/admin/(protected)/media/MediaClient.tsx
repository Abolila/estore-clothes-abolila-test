'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from '@/components/admin/ui'
import { adminCopy, postStatusLabel } from '@/lib/admin-copy'

type Asset = { id: string; kind: string; style: string; prompt: string; url: string | null; status: string; model: string | null }
type Style = { style: string; kind: string; prompt: string }
type Post = { id: string; platform: string; caption: string; status: string; error: string | null; media: { url: string | null; status: string } | null; mediaAssetId: string | null }

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const j = await res.json().catch(() => ({}))
  return { ok: res.ok, j }
}

export function MediaClient({ locale }: { locale: string }) {
  const copy = adminCopy(locale)
  const [assets, setAssets] = useState<Asset[]>([])
  const [styles, setStyles] = useState<Style[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [configured, setConfigured] = useState<Record<string, boolean>>({})
  const [style, setStyle] = useState('')
  const [platform, setPlatform] = useState('instagram')
  const [caption, setCaption] = useState('')
  const [mediaId, setMediaId] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const [m, s] = await Promise.all([fetch('/api/admin/media'), fetch('/api/admin/social')])
    if (m.ok) { const j = await m.json(); setAssets(j.assets); setStyles(j.styles) }
    if (s.ok) { const j = await s.json(); setPosts(j.posts); setConfigured(j.configured) }
  }, [])
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t) }, [load])

  const done = (r: { ok: boolean; j: { error?: string } }, okText: string) => { setMsg(r.ok ? okText : r.j.error || 'Failed'); load() }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{copy.media}</h1>
      <p className="text-sm text-muted-foreground">{copy.mediaHint}</p>
      {msg && <p role="status" className="text-sm">{msg}</p>}

      <Card>
        <CardHeader><CardTitle>{copy.mediaQueue}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Select value={style} onChange={(e) => setStyle(e.target.value)} className="w-64" placeholder={copy.chooseStyle}
              options={styles.map((s) => ({ value: s.style, label: `${s.style} (${s.kind})` }))} />
            <Button disabled={!style} onClick={async () => done(await call('/api/admin/media', 'POST', { style }), 'Generation request queued (needs the image-AI service or an uploaded file before approval)')}>
              {copy.requestGeneration}
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {assets.map((a) => (
              <div key={a.id} className="space-y-2 rounded-lg border p-2">
                <div className="aspect-[4/5] overflow-hidden rounded bg-muted">
                  {a.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.url} alt={a.style} className="h-full w-full object-cover" />
                  ) : <p className="p-2 text-xs text-muted-foreground">{copy.awaitingFile}</p>}
                </div>
                <div className="flex items-center justify-between text-xs"><span>{a.style}</span><Badge variant="outline">{
                  a.status === 'PENDING' ? (locale === 'ar' ? 'قيد الانتظار' : locale === 'he' ? 'ממתין' : 'Pending')
                  : a.status === 'APPROVED' ? (locale === 'ar' ? 'معتمد' : locale === 'he' ? 'אושר' : 'Approved')
                  : a.status === 'REJECTED' ? (locale === 'ar' ? 'مرفوض' : locale === 'he' ? 'נדחה' : 'Rejected')
                  : a.status
                }</Badge></div>
                <div className="flex gap-1">
                  <Button size="sm" disabled={a.status === 'APPROVED' || !a.url} onClick={async () => done(await call('/api/admin/media', 'PATCH', { id: a.id, status: 'APPROVED' }), copy.approve)}>{copy.approve}</Button>
                  <Button size="sm" variant="outline" disabled={a.status === 'REJECTED'} onClick={async () => done(await call('/api/admin/media', 'PATCH', { id: a.id, status: 'REJECTED' }), copy.reject)}>{copy.reject}</Button>
                </div>
              </div>
            ))}
            {assets.length === 0 && <p className="text-muted-foreground">{locale === 'ar' ? 'لا وسائط بعد.' : locale === 'he' ? 'עדיין אין מדיה.' : 'No media yet.'}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{copy.socialPosts}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            {locale === 'ar' ? 'متصل:' : locale === 'he' ? 'מחובר:' : 'Connected:'} Facebook {configured.facebook ? '✓' : '✗'} · Instagram {configured.instagram ? '✓' : '✗'} · TikTok ✗ {locale === 'ar' ? '(عيّن الرموز في الإعدادات لتفعيل النشر)' : locale === 'he' ? '(הגדירו אסימונים כדי לאפשר פרסום)' : '(set the tokens in .env to enable publishing)'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Select value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-40" options={['instagram', 'facebook', 'tiktok'].map((p) => ({ value: p, label: p }))} />
            <Select value={mediaId} onChange={(e) => setMediaId(e.target.value)} className="w-56" placeholder={copy.attachMedia}
              options={assets.filter((a) => a.status === 'APPROVED').map((a) => ({ value: a.id, label: a.style }))} />
            <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder={locale === 'ar' ? 'التعليق' : locale === 'he' ? 'כיתוב' : 'Caption'} className="min-w-[240px] flex-1" />
            <Button disabled={!caption.trim()} onClick={async () => { const r = await call('/api/admin/social', 'POST', { platform, caption, mediaAssetId: mediaId || undefined }); if (r.ok) setCaption(''); done(r, copy.saveDraft) }}>{copy.saveDraft}</Button>
          </div>
          {posts.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2 border-b pb-2">
              <Badge variant="secondary">{p.platform}</Badge><Badge variant="outline">{postStatusLabel(p.status, locale)}</Badge>
              <span className="min-w-[200px] flex-1 text-sm">{p.caption}</span>
              {p.error && <span className="text-xs text-destructive">{p.error}</span>}
              {p.status === 'DRAFT' && <Button size="sm" onClick={async () => done(await call('/api/admin/social', 'PATCH', { id: p.id, action: 'approve' }), copy.approve)}>{copy.approve}</Button>}
              {(p.status === 'APPROVED' || p.status === 'FAILED') && <Button size="sm" onClick={async () => done(await call('/api/admin/social', 'PATCH', { id: p.id, action: 'publish' }), copy.publishNow)}>{copy.publishNow}</Button>}
              {p.status !== 'PUBLISHED' && <Button size="sm" variant="outline" onClick={async () => done(await call('/api/admin/social', 'PATCH', { id: p.id, action: 'delete' }), copy.delete)}>{copy.delete}</Button>}
            </div>
          ))}
          {posts.length === 0 && <p className="text-muted-foreground">{locale === 'ar' ? 'لا منشورات بعد.' : locale === 'he' ? 'עדיין אין פוסטים.' : 'No posts yet.'}</p>}
        </CardContent>
      </Card>
    </div>
  )
}
