import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/api-auth'
import {
  loadImageAiConfig,
  readActiveServiceConfig,
  resolveActiveConfigPath,
} from '@/lib/image-ai-config'
import { checkImageAiHealth, fetchImageAiJson } from '@/lib/image-ai-client'

export async function GET() {
  const auth = await requirePermission('ai.view')
  if (auth instanceof NextResponse) return auth

  const local = await loadImageAiConfig()
  let activeConfig: unknown = null
  try {
    activeConfig = await readActiveServiceConfig(local.activeConfigFile)
  } catch {
    activeConfig = { error: 'Could not read active config file' }
  }

  const health = await checkImageAiHealth()
  let remote: unknown = null
  if (health.available) {
    const remoteRes = await fetchImageAiJson<{
      active_config_file: string
      config: unknown
      rembg_model: string
    }>('/api/models')
    remote = remoteRes.ok ? remoteRes.data : { error: remoteRes.error }
  }

  return NextResponse.json({
    brand: 'أبوليلى',
    local: {
      ...local,
      activeConfigPath: resolveActiveConfigPath(local.activeConfigFile),
      activeConfig,
      updateCommand: local.updateCommand ?? 'pnpm image-ai:models',
      modelsDir: local.modelsDir ?? 'apps/image-ai/models',
      docs: local.docs ?? 'docs/AI_MODELS.md',
      offlineDefault: local.offlineDefault ?? true,
    },
    service: {
      ...health,
      remote,
    },
  })
}