import { readFile, writeFile } from 'fs/promises'
import path from 'path'

export interface LocalImageAiConfig {
  version: number
  activeConfigFile: string
  serviceUrl: string
  offlineDefault?: boolean
  updateCommand?: string
  modelsDir?: string
  docs?: string
  models: Array<{
    id: string
    name: string
    purpose: string
    engine: string
    file: string | null
    path?: string | null
    active: boolean
    cpuOnly: boolean
    required?: boolean
    updateId?: string
    checksumSha256?: string
  }>
  variationPresets: string[]
}

const CONFIG_PATH = path.join(process.cwd(), 'config', 'image-ai-models.json')

let cachedConfig: LocalImageAiConfig | null = null
let cachedMtime = 0

async function getConfigMtime(): Promise<number> {
  const { stat } = await import('fs/promises')
  try {
    const s = await stat(CONFIG_PATH)
    return s.mtimeMs
  } catch {
    return 0
  }
}

export async function loadImageAiConfig(
  forceReload = false
): Promise<LocalImageAiConfig> {
  const mtime = await getConfigMtime()
  if (!forceReload && cachedConfig && cachedMtime === mtime) {
    return cachedConfig
  }
  const raw = await readFile(CONFIG_PATH, 'utf-8')
  const parsed = JSON.parse(raw) as LocalImageAiConfig
  const { existsSync } = await import('fs')
  parsed.models = parsed.models.map((model) => {
    if (!model.file) return model
    const filePath = path.join(process.cwd(), model.path || path.join(parsed.modelsDir || 'apps/image-ai/models', model.file))
    const present = existsSync(filePath)
    return { ...model, active: Boolean(model.active && present) }
  })
  cachedConfig = parsed
  cachedMtime = mtime
  return cachedConfig
}

export async function reloadImageAiConfig(): Promise<LocalImageAiConfig> {
  cachedConfig = null
  cachedMtime = 0
  return loadImageAiConfig(true)
}

export function resolveActiveConfigPath(activeConfigFile: string): string {
  // Prefer the path as stored in config (e.g. apps/image-ai/config/models.json).
  const joined = path.join(/* turbopackIgnore: true */ process.cwd(), activeConfigFile)
  return joined
}

export async function readActiveServiceConfig(activeConfigFile: string): Promise<unknown> {
  const full = resolveActiveConfigPath(activeConfigFile)
  const raw = await readFile(full, 'utf-8')
  return JSON.parse(raw)
}

export async function touchConfigReloadMarker(): Promise<void> {
  const config = await loadImageAiConfig(true)
  const markerPath = path.join(
    path.dirname(resolveActiveConfigPath(config.activeConfigFile)),
    '.reload-marker'
  )
  await writeFile(markerPath, new Date().toISOString(), 'utf-8')
}