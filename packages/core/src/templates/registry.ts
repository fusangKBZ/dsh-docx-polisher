import type { FormatTemplate, TemplateStorageAdapter, TemplateStoreData } from '../types.ts'
import { BUILTIN_TEMPLATES, cloneTemplate } from '../ooxml/templates.ts'

export class TemplateRegistry {
  private readonly adapter: TemplateStorageAdapter
  private cache: TemplateStoreData | undefined

  constructor(adapter: TemplateStorageAdapter) {
    this.adapter = adapter
  }

  invalidateCache(): void {
    this.cache = undefined
  }

  private async loadRaw(): Promise<TemplateStoreData> {
    if (this.cache) return this.cache
    const parsed = await this.adapter.load()
    this.cache = {
      activeTemplateId: typeof parsed?.activeTemplateId === 'string' && parsed.activeTemplateId
        ? parsed.activeTemplateId
        : 'gbt9704',
      templates: parsed?.templates && typeof parsed.templates === 'object' ? { ...parsed.templates } : {},
    }
    return this.cache
  }

  private async persist(): Promise<void> {
    if (!this.cache) return
    await this.adapter.save(this.cache)
  }

  async list(): Promise<{ activeTemplateId: string; templates: FormatTemplate[] }> {
    const data = await this.loadRaw()
    const merged: FormatTemplate[] = []
    const seen = new Set<string>()

    for (const builtin of BUILTIN_TEMPLATES) {
      const override = data.templates[builtin.id]
      merged.push(cloneTemplate(override ? { ...builtin, ...override, id: builtin.id, builtin: true } : builtin))
      seen.add(builtin.id)
    }

    for (const [id, tpl] of Object.entries(data.templates)) {
      if (seen.has(id)) continue
      merged.push(cloneTemplate({ ...tpl, id, builtin: false }))
    }

    const activeExists = merged.some(t => t.id === data.activeTemplateId)
    return {
      activeTemplateId: activeExists ? data.activeTemplateId : 'gbt9704',
      templates: merged,
    }
  }

  async get(id?: string): Promise<FormatTemplate> {
    const { activeTemplateId, templates } = await this.list()
    const targetId = id && id.trim() !== '' ? id.trim() : activeTemplateId
    const found = templates.find(t => t.id === targetId)
    return cloneTemplate(found ?? templates[0]!)
  }

  async save(template: FormatTemplate): Promise<FormatTemplate> {
    const data = await this.loadRaw()
    const isBuiltin = BUILTIN_TEMPLATES.some(b => b.id === template.id)
    const cleanId = template.id && template.id.trim() !== ''
      ? template.id.trim()
      : `custom-${Date.now()}`
    const normalized: FormatTemplate = cloneTemplate({
      ...template,
      id: cleanId,
      builtin: isBuiltin,
    })
    data.templates[cleanId] = normalized
    await this.persist()
    return cloneTemplate(normalized)
  }

  async resetBuiltin(id: string): Promise<FormatTemplate> {
    const builtin = BUILTIN_TEMPLATES.find(b => b.id === id)
    if (!builtin) {
      throw new Error(`模板「${id}」不是内置模板，无法重置`)
    }
    const data = await this.loadRaw()
    delete data.templates[id]
    await this.persist()
    return cloneTemplate(builtin)
  }

  async remove(id: string): Promise<void> {
    if (BUILTIN_TEMPLATES.some(b => b.id === id)) {
      throw new Error('内置模板不可删除，可使用「重置为默认」恢复初始参数')
    }
    const data = await this.loadRaw()
    delete data.templates[id]
    if (data.activeTemplateId === id) {
      data.activeTemplateId = 'gbt9704'
    }
    await this.persist()
  }

  async setActive(id: string): Promise<string> {
    const data = await this.loadRaw()
    data.activeTemplateId = id
    await this.persist()
    return id
  }
}
