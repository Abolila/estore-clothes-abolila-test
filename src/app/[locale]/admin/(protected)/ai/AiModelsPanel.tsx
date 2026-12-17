'use client'

import { useCallback, useEffect, useState } from 'react'
import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from '@/components/admin/ui'

interface ModelsResponse {
  brand: string
  local: {
    models: Array<{
      id: string
      name: string
      purpose: string
      engine: string
      file: string | null
      active: boolean
    }>
    activeConfigPath: string
    activeConfig: unknown
    variationPresets: string[]
  }
  service: {
    available: boolean
    status?: string
    version?: string
    error?: string
    remote?: unknown
  }
}

export function AiModelsPanel() {
  const [data, setData] = useState<ModelsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [reloading, setReloading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/ai/models')
      if (!res.ok) throw new Error('Failed to load models')
      setData(await res.json())
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Load failed')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const reload = async () => {
    setReloading(true)
    setMessage(null)
    try {
      const res = await fetch('/api/admin/ai/reload', { method: 'POST' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Reload failed')
      setMessage(body.service?.message ?? 'Config reloaded')
      await load()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Reload failed')
    } finally {
      setReloading(false)
    }
  }

  if (loading && !data) {
    return <p className="text-muted-foreground">Loading local AI models…</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Local AI models</h1>
          <p className="text-muted-foreground">
            CPU-only models (no paid APIs). Works from local config when the image service is offline.
          </p>
        </div>
        <Button onClick={reload} isLoading={reloading}>
          Reload config
        </Button>
      </div>

      {message && (
        <div className="rounded-lg border bg-muted/50 p-3 text-sm">{message}</div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Image service</CardTitle>
          <Badge variant={data?.service.available ? 'success' : 'warning'}>
            {data?.service.available ? 'Online' : 'Offline'}
          </Badge>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-1">
          {data?.service.available ? (
            <>
              <p>Status: {data.service.status}</p>
              <p>Version: {data.service.version}</p>
            </>
          ) : (
            <p>
              {data?.service.error ||
                'Service unreachable — model list below still reflects local configuration.'}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active config file</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <code className="block rounded bg-muted p-2 text-xs break-all">
            {data?.local.activeConfigPath}
          </code>
          <pre className="max-h-64 overflow-auto rounded bg-muted p-3 text-xs">
            {JSON.stringify(data?.local.activeConfig, null, 2)}
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Registered models</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {data?.local.models.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-medium">{m.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.purpose} · {m.engine}
                    {m.file ? ` · ${m.file}` : ''}
                  </p>
                </div>
                <Badge variant={m.active ? 'success' : 'secondary'}>
                  {m.active ? 'Active' : 'Inactive'}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            Variation presets: {data?.local.variationPresets.join(', ')}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}