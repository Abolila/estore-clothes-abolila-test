import { isProductionRuntime } from './jwt-secret'

const DEFAULT_TIMEOUT_MS = 4000

export function getImageAiBaseUrl(): string | null {
  const url = (
    process.env.IMAGE_AI_URL ||
    process.env.IMAGE_AI_SERVICE_URL ||
    ''
  ).trim()
  if (url) return url.replace(/\/$/, '')
  if (isProductionRuntime()) return null
  return 'http://localhost:8000'
}

/** Optional bearer token for the external image microservice. */
export function imageAiAuthHeaders(): Record<string, string> {
  const key = process.env.IMAGE_AI_API_KEY?.trim()
  if (!key) return {}
  return {
    Authorization: `Bearer ${key}`,
    'x-image-ai-api-key': key,
  }
}

export interface ImageAiHealth {
  available: boolean
  status?: string
  version?: string
  error?: string
  offline?: boolean
  local_weights?: {
    offline?: boolean
    models_dir?: string
    u2net_present?: boolean
    u2net_path?: string
  }
}

export async function checkImageAiHealth(): Promise<ImageAiHealth> {
  const base = getImageAiBaseUrl()
  if (!base) {
    return { available: false, error: 'IMAGE_AI_URL not configured' }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS)
  try {
    const res = await fetch(`${base}/health`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: imageAiAuthHeaders(),
    })
    clearTimeout(timer)
    if (!res.ok) {
      return { available: false, error: `HTTP ${res.status}` }
    }
    const data = (await res.json()) as {
      status?: string
      version?: string
      offline?: boolean
      local_weights?: ImageAiHealth['local_weights']
    }
    return {
      available: true,
      status: data.status,
      version: data.version,
      offline: data.offline,
      local_weights: data.local_weights,
    }
  } catch (e) {
    clearTimeout(timer)
    const message = e instanceof Error ? e.message : 'Unavailable'
    return { available: false, error: message }
  }
}

export async function fetchImageAiJson<T>(
  path: string,
  init?: RequestInit
): Promise<{ ok: boolean; data?: T; error?: string; available: boolean }> {
  const base = getImageAiBaseUrl()
  if (!base) {
    return {
      ok: false,
      available: false,
      error: 'IMAGE_AI_URL not configured',
    }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS)
  try {
    const res = await fetch(`${base}${path}`, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        ...imageAiAuthHeaders(),
        ...(init?.headers as Record<string, string> | undefined),
      },
    })
    clearTimeout(timer)
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      return {
        ok: false,
        available: true,
        error: text || `HTTP ${res.status}`,
      }
    }
    const data = (await res.json()) as T
    return { ok: true, data, available: true }
  } catch (e) {
    clearTimeout(timer)
    return {
      ok: false,
      available: false,
      error: e instanceof Error ? e.message : 'Image service unavailable',
    }
  }
}

export async function fetchImageAiBuffer(
  path: string
): Promise<{ ok: boolean; buffer?: Buffer; contentType?: string; error?: string }> {
  const base = getImageAiBaseUrl()
  if (!base) {
    return { ok: false, error: 'IMAGE_AI_URL not configured' }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30000)
  try {
    const res = await fetch(`${base}${path}`, {
      signal: controller.signal,
      headers: imageAiAuthHeaders(),
    })
    clearTimeout(timer)
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` }
    }
    const arrayBuffer = await res.arrayBuffer()
    return {
      ok: true,
      buffer: Buffer.from(arrayBuffer),
      contentType: res.headers.get('content-type') || 'image/jpeg',
    }
  } catch (e) {
    clearTimeout(timer)
    return {
      ok: false,
      error: e instanceof Error ? e.message : 'Image service unavailable',
    }
  }
}