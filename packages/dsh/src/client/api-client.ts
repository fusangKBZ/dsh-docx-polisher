import type { BetterSidebarService } from 'dsh-better-sidebar'
import type {
  ApplyChangesRequest,
  ApplyChangesResponse,
  FormatTemplate,
  InspectResult,
  OptimizeMode,
  ParagraphSuggestion,
  SelectionAiRequest,
  SelectionAiResponse,
} from '@docx-polisher/core'

export interface DocxPolisherApiClient {
  fileUrl(sessionId: string, path: string, cwd?: string, cacheBust?: number): string
  fetchDocxBytes(sessionId: string, path: string, cwd?: string, cacheBust?: number): Promise<ArrayBuffer>
  fetchOriginalPreviewBytes(params: {
    sessionId: string
    cwd?: string
    sourcePath: string
  }): Promise<ArrayBuffer>
  fetchDraftPreviewBytes(params: {
    sessionId: string
    cwd?: string
    sourcePath: string
    templateId?: string
    suggestions: ApplyChangesRequest['suggestions']
  }): Promise<ArrayBuffer>
  listTemplates(): Promise<{ activeTemplateId: string; templates: FormatTemplate[] }>
  saveTemplate(template: FormatTemplate, setActive?: boolean): Promise<FormatTemplate>
  resetTemplate(id: string): Promise<FormatTemplate>
  deleteTemplate(id: string): Promise<void>
  setActiveTemplate(id: string): Promise<string>
  extractTemplateFromDocx(sessionId: string, path: string, name?: string, cwd?: string): Promise<FormatTemplate>
  inspectDoc(sessionId: string, path: string, templateId?: string, cwd?: string): Promise<InspectResult>
  applyChanges(req: ApplyChangesRequest): Promise<ApplyChangesResponse>
  optimizeSelection(req: SelectionAiRequest): Promise<SelectionAiResponse>
  optimizeDocument(params: {
    sessionId: string
    cwd?: string
    path: string
    templateId?: string
    mode: OptimizeMode
    customInstruction?: string
  }): Promise<{
    suggestions: ParagraphSuggestion[]
    provider: string
    model: string
    analyzedParagraphs?: number
    batchCount?: number
  }>
}

export function createDocxPolisherApi(sidebar?: BetterSidebarService): DocxPolisherApiClient {
  const resolveUrl = (route: string): string => {
    if (sidebar && typeof sidebar.hostRouteUrl === 'function') {
      return sidebar.hostRouteUrl(route)
    }
    const clean = route.replace(/^\/+/, '')
    if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
      return new URL(clean, window.location.href).toString()
    }
    return `/${clean}`
  }

  const post = async <T>(method: string, payload: unknown): Promise<T> => {
    const res = await fetch(resolveUrl(`docx-polisher/api/${method}`), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload ?? {}),
    })
    const json = (await res.json()) as { ok?: boolean; data?: T; error?: string }
    if (!res.ok || json.ok !== true) {
      throw new Error(json.error || `请求失败 (${res.status})`)
    }
    return json.data as T
  }

  const fileUrl = (sessionId: string, path: string, cwd?: string, cacheBust?: number): string => {
    const qs = new URLSearchParams({ sessionId, path })
    if (cwd) qs.set('cwd', cwd)
    if (cacheBust) qs.set('t', String(cacheBust))
    return resolveUrl(`docx-polisher/file?${qs.toString()}`)
  }

  return {
    fileUrl,
    async fetchDocxBytes(sessionId, path, cwd, cacheBust) {
      const res = await fetch(fileUrl(sessionId, path, cwd, cacheBust), { cache: 'no-store' })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(text || `加载文档失败 (${res.status})`)
      }
      return res.arrayBuffer()
    },
    async fetchOriginalPreviewBytes(params) {
      const res = await fetch(resolveUrl('docx-polisher/preview-original'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(params),
      })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(text || `加载原文预览失败 (${res.status})`)
      }
      return res.arrayBuffer()
    },
    async fetchDraftPreviewBytes(params) {
      const res = await fetch(resolveUrl('docx-polisher/preview-drafts'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(params),
      })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(text || `渲染修订预览失败 (${res.status})`)
      }
      return res.arrayBuffer()
    },
    listTemplates: () => post('templates.list', {}),
    saveTemplate: (template, setActive = true) => post('templates.save', { template, setActive }),
    resetTemplate: (id) => post('templates.reset', { id }),
    deleteTemplate: async (id) => {
      await post('templates.delete', { id })
    },
    setActiveTemplate: async (id) => {
      const res = await post<{ activeTemplateId: string }>('templates.setActive', { id })
      return res.activeTemplateId
    },
    extractTemplateFromDocx: (sessionId, path, name, cwd) =>
      post('templates.extractFromDocx', { sessionId, path, name, cwd }),
    inspectDoc: (sessionId, path, templateId, cwd) =>
      post('doc.inspect', { sessionId, path, templateId, cwd }),
    applyChanges: (req) => post('doc.apply', req),
    optimizeSelection: (req) => post('doc.optimizeSelection', req),
    optimizeDocument: (params) => post('doc.optimizeDocument', params),
  }
}
