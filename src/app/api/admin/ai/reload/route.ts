import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/api-auth'
import {
  reloadImageAiConfig,
  readActiveServiceConfig,
  touchConfigReloadMarker,
} from '@/lib/image-ai-config'
import { fetchImageAiJson } from '@/lib/image-ai-client'
import { prisma } from '@/lib/db'

export async function POST() {
  const auth = await requirePermission('ai.manage')
  if (auth instanceof NextResponse) return auth

  const local = await reloadImageAiConfig()
  await touchConfigReloadMarker()

  let activeConfig: unknown = null
  try {
    activeConfig = await readActiveServiceConfig(local.activeConfigFile)
  } catch (e) {
    activeConfig = {
      error: e instanceof Error ? e.message : 'Failed to read config',
    }
  }

  const remoteRes = await fetchImageAiJson<{
    success: boolean
    reloaded_at: string
    config: unknown
  }>('/api/config/reload', { method: 'POST' })

  await prisma.auditLog.create({
    data: {
      userId: auth.user.id,
      action: 'UPDATE',
      entity: 'ImageAiConfig',
      entityId: 'models',
      newValue: JSON.stringify({
        localReloaded: true,
        serviceReloaded: remoteRes.ok,
      }),
    },
  })

  return NextResponse.json({
    success: true,
    local: { config: local, activeConfig },
    service: {
      available: remoteRes.available,
      reloaded: remoteRes.ok,
      detail: remoteRes.ok ? remoteRes.data : remoteRes.error,
      message: remoteRes.available
        ? remoteRes.ok
          ? 'Local and service config reloaded'
          : 'Local config reloaded; service reload failed'
        : 'Local config reloaded; image service is offline',
    },
  })
}