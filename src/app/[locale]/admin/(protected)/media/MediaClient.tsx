'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from '@/components/admin/ui'

type Asset = { id: string; kind: string; style: string; prompt: string; url: string | null; status: string; model: string | null }
type Style = { style: string; kind: string; prompt: string }
type Post = { id: string; platform: string; caption: string; status: string; error: string | null; media: { url: string | null; status: string } | null; mediaAssetId: string | null }

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const j = await res.json().catch(() => ({}))
  return { ok: res.ok, j }
}

export function MediaClient() {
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
      <h1 className="text-2xl font-bold">Media &amp; Social</h1>
      <p className="text-sm text-muted-foreground">Nothing is shown in the Lookbook or posted to social media until you approve it here.</p>
      {msg && <p role="status" className="text-sm">{msg}</p>}

      <Card>
        <CardHeader><CardTitle>Media approval queue</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Select value={style} onChange={(e) => setStyle(e.target.value)} className="w-64" placeholder="Choose a style"
              options={styles.map((s) => ({ value: s.style, label: `${s.style} (${s.kind})` }))} />
            <Button disabled={!style} onClick={async () => done(await call('/api/admin/media', 'POST', { style }), 'Generation request queued (needs the image-AI service or an uploaded file before approval)')}>
              Request generation
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {assets.map((a) => (
              <div key={a.id} className="space-y-2 rounded-lg border p-2">
                <div className="aspect-[4/5] overflow-hidden rounded bg-muted">
                  {a.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.url} alt={a.style} className="h-full w-full object-cover" />
                  ) : <p className="p-2 text-xs text-muted-foreground">Awaiting file</p>}
                </div>
                <div className="flex items-center justify-between text-xs"><span>{a.style}</span><Badge variant="outline">{a.status}</Badge></div>
                <div className="flex gap-1">
                  <Button size="sm" disabled={a.status === 'APPROVED' || !a.url} onClick={async () => done(await call('/api/admin/media', 'PATCH', { id: a.id, status: 'APPROVED' }), 'Approved')}>Approve</Button>
                  <Button size="sm" variant="outline" disabled={a.status === 'REJECTED'} onClick={async () => done(await call('/api/admin/media', 'PATCH', { id: a.id, status: 'REJECTED' }), 'Rejected')}>Reject</Button>
                </div>
              </div>
            ))}
            {assets.length === 0 && <p className="text-muted-foreground">No media yet.</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Social posts</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Connected: Facebook {configured.facebook ? '✓' : '✗'} · Instagram {configured.instagram ? '✓' : '✗'} · TikTok ✗ (set the tokens in .env to enable publishing)
          </p>
          <div className="flex flex-wrap gap-2">
            <Select value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-40" options={['instagram', 'facebook', 'tiktok'].map((p) => ({ value: p, label: p }))} />
            <Select value={mediaId} onChange={(e) => setMediaId(e.target.value)} className="w-56" placeholder="Attach approved media"
              options={assets.filter((a) => a.status === 'APPROVED').map((a) => ({ value: a.id, label: a.style }))} />
            <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption" className="min-w-[240px] flex-1" />
            <Button disabled={!caption.trim()} onClick={async () => { const r = await call('/api/admin/social', 'POST', { platform, caption, mediaAssetId: mediaId || undefined }); if (r.ok) setCaption(''); done(r, 'Draft saved') }}>Save draft</Button>
          </div>
          {posts.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2 border-b pb-2">
              <Badge variant="secondary">{p.platform}</Badge><Badge variant="outline">{p.status}</Badge>
              <span className="min-w-[200px] flex-1 text-sm">{p.caption}</span>
              {p.error && <span className="text-xs text-destructive">{p.error}</span>}
              {p.status === 'DRAFT' && <Button size="sm" onClick={async () => done(await call('/api/admin/social', 'PATCH', { id: p.id, action: 'approve' }), 'Approved')}>Approve</Button>}
              {(p.status === 'APPROVED' || p.status === 'FAILED') && <Button size="sm" onClick={async () => done(await call('/api/admin/social', 'PATCH', { id: p.id, action: 'publish' }), 'Published')}>Publish now</Button>}
              {p.status !== 'PUBLISHED' && <Button size="sm" variant="outline" onClick={async () => done(await call('/api/admin/social', 'PATCH', { id: p.id, action: 'delete' }), 'Deleted')}>Delete</Button>}
            </div>
          ))}
          {posts.length === 0 && <p className="text-muted-foreground">No posts yet.</p>}
        </CardContent>
      </Card>
    </div>
  )
}
