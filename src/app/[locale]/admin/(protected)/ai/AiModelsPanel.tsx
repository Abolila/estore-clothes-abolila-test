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
      path?: string | null
      active: boolean
      required?: boolean
      updateId?: string
      checksumSha256?: string
    }>
    activeConfigPath: string
    activeConfig: unknown
    variationPresets: string[]
    updateCommand?: string
    modelsDir?: string
    docs?: string
    offlineDefault?: boolean
  }
  service: {
    available: boolean
    status?: string
    version?: string
    error?: string
    offline?: boolean
    local_weights?: {
      u2net_present?: boolean
      u2net_path?: string
      models_dir?: string
    }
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

  const updateCmd = data?.local.updateCommand || 'pnpm image-ai:models'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Local AI models</h1>
          <p className="text-muted-foreground">
            Free CPU models only — no paid cloud APIs. Weights live under{' '}
            <code className="text-xs">{data?.local.modelsDir || 'apps/image-ai/models'}</code>.
            Inference stays offline (`IMAGE_AI_OFFLINE=1`).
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
          <div className="flex gap-2">
            <Badge variant={data?.service.available ? 'success' : 'warning'}>
              {data?.service.available ? 'Online' : 'Offline'}
            </Badge>
            {data?.service.available && (
              <Badge variant={data.service.offline !== false ? 'success' : 'warning'}>
                {data.service.offline !== false ? 'Local weights' : 'Network allowed'}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-1">
          {data?.service.available ? (
            <>
              <p>Status: {data.service.status}</p>
              <p>Version: {data.service.version}</p>
              {data.service.local_weights && (
                <p>
                  U²-Net:{' '}
                  {data.service.local_weights.u2net_present ? 'present' : 'missing'}{' '}
                  {data.service.local_weights.u2net_path
                    ? `(${data.service.local_weights.u2net_path})`
                    : ''}
                </p>
              )}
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
          <CardTitle>How to update a model</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Download / refresh one model by id (setup time only — not during requests):
          </p>
          <pre className="overflow-x-auto rounded bg-muted p-3 text-xs text-foreground">
            {`${updateCmd} -- rembg-u2net\n${updateCmd} -- realesrgan-x4plus-anime --record\n${updateCmd}:verify`}
          </pre>
          <p>
            Docs: <code className="text-xs">{data?.local.docs || 'docs/AI_MODELS.md'}</code>
          </p>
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
                    {m.required ? ' · required' : ''}
                    {m.updateId ? ` · update: ${m.updateId}` : ''}
                  </p>
                  {m.checksumSha256 && (
                    <p className="text-xs text-muted-foreground font-mono break-all">
                      sha256:{m.checksumSha256.slice(0, 16)}…
                    </p>
                  )}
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
