import {
  OPENAI_PROVIDER_PRESETS,
  TemplateRegistry,
  type OpenAiTransportConfig,
  type TemplateStorageAdapter,
  type TemplateStoreData,
} from '@docx-polisher/core'

const SETTINGS_KEY = 'docx_polisher_wps_settings_v1'
const TEMPLATES_KEY = 'docx_polisher_wps_templates_v1'

export interface WpsAddinSettings extends OpenAiTransportConfig {
  presetId: string
  authorName: string
  autoSyncSelection: boolean
  autoCheckUpdates: boolean
  githubRepo: string
  githubMirrorPrefix: string
}

export const DEFAULT_WPS_SETTINGS: WpsAddinSettings = {
  presetId: OPENAI_PROVIDER_PRESETS[0]!.id,
  providerName: OPENAI_PROVIDER_PRESETS[0]!.label,
  baseUrl: OPENAI_PROVIDER_PRESETS[0]!.baseUrl,
  apiKey: '',
  model: OPENAI_PROVIDER_PRESETS[0]!.defaultModel,
  temperature: 0.2,
  timeoutMs: 90_000,
  authorName: 'WPS公文助手',
  autoSyncSelection: true,
  autoCheckUpdates: true,
  githubRepo: 'fusangKBZ/dsh-docx-polisher',
  githubMirrorPrefix: '',
}

export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function defaultKvStore(): KeyValueStore {
  if (typeof globalThis.localStorage !== 'undefined') {
    return globalThis.localStorage
  }
  const mem = new Map<string, string>()
  return {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v)
    },
  }
}

export function loadWpsSettings(storage: KeyValueStore = defaultKvStore()): WpsAddinSettings {
  try {
    const raw = storage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_WPS_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<WpsAddinSettings>
    return {
      ...DEFAULT_WPS_SETTINGS,
      ...parsed,
    }
  } catch {
    return { ...DEFAULT_WPS_SETTINGS }
  }
}

export function saveWpsSettings(
  settings: WpsAddinSettings,
  storage: KeyValueStore = defaultKvStore(),
): void {
  storage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export function createBrowserTemplateRegistry(
  storage: KeyValueStore = defaultKvStore(),
): TemplateRegistry {
  const adapter: TemplateStorageAdapter = {
    async load(): Promise<Partial<TemplateStoreData> | null> {
      try {
        const raw = storage.getItem(TEMPLATES_KEY)
        return raw ? (JSON.parse(raw) as Partial<TemplateStoreData>) : null
      } catch {
        return null
      }
    },
    async save(data: TemplateStoreData): Promise<void> {
      storage.setItem(TEMPLATES_KEY, JSON.stringify(data))
    },
  }
  return new TemplateRegistry(adapter)
}

export async function exportConfigBundle(
  storage: KeyValueStore = defaultKvStore(),
): Promise<string> {
  const settings = loadWpsSettings(storage)
  const rawTemplates = storage.getItem(TEMPLATES_KEY)
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: { ...settings, apiKey: '' },
      templates: rawTemplates ? JSON.parse(rawTemplates) : null,
    },
    null,
    2,
  )
}

export async function importConfigBundle(
  jsonText: string,
  storage: KeyValueStore = defaultKvStore(),
): Promise<WpsAddinSettings> {
  const parsed = JSON.parse(jsonText) as {
    settings?: Partial<WpsAddinSettings>
    templates?: TemplateStoreData | null
  }
  const current = loadWpsSettings(storage)
  const merged: WpsAddinSettings = {
    ...current,
    ...(parsed.settings ?? {}),
    // Keep existing API key if imported file left apiKey blank
    apiKey: parsed.settings?.apiKey?.trim() ? parsed.settings.apiKey.trim() : current.apiKey,
  }
  saveWpsSettings(merged, storage)
  if (parsed.templates && typeof parsed.templates === 'object') {
    storage.setItem(TEMPLATES_KEY, JSON.stringify(parsed.templates))
  }
  return merged
}
