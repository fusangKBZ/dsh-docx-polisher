import { readFile, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, isAbsolute, join, resolve } from 'node:path'
import type {
  ApplyChangesRequest,
  FormatTemplate,
  OptimizeMode,
  SelectionAiRequest,
} from '../shared/types.ts'
import { applyDocxFixesAndEdits } from '../ooxml/gbt9704-fixer.ts'
import { extractTemplateFromDocx, inspectDocxBuffer } from '../ooxml/gbt9704-rules.ts'
import { revertTrackedChangesToOriginalBuffer } from '../ooxml/track-changes.ts'
import { runDocumentAiOptimize, runSelectionAi } from './ai-optimizer.ts'
import { defaultOptimizedPathOf, registerDocxPolisherTools } from './agent-tools.ts'
import { TemplateStore } from './template-store.ts'
import type { HostContext, HostHttpRequest, HostHttpResponse } from './types.ts'

export const name = 'docx-polisher'
export const inject = ['webServer', 'sessions', 'connection', 'tools']

const MAX_JSON_BYTES = 4 * 1024 * 1024

function writeJson(res: HostHttpResponse, status: number, body: unknown): void {
  if (res.headersSent) return
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(payload)
}

async function readJsonBody(req: HostHttpRequest): Promise<Record<string, unknown>> {
  const chunks: Uint8Array[] = []
  let total = 0
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk
    total += buf.byteLength
    if (total > MAX_JSON_BYTES) {
      throw new Error('请求体超过大小限制')
    }
    chunks.push(buf)
  }
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (!text) return {}
  const parsed = JSON.parse(text) as unknown
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('请求体必须为 JSON 对象')
  }
  return parsed as Record<string, unknown>
}

function expandHome(raw: string): string {
  if (raw === '~') return homedir()
  if (raw.startsWith('~/') || raw.startsWith('~\\')) return join(homedir(), raw.slice(2))
  return raw
}

function resolveDocxPath(cwd: string, rawPath: string): string {
  const expanded = expandHome(rawPath.trim())
  const target = resolve(isAbsolute(expanded) ? expanded : join(cwd, expanded))
  if (!target.toLowerCase().endsWith('.docx')) {
    throw new Error('仅支持处理 .docx 格式的 Word 文档')
  }
  return target
}

async function resolveSessionCwd(ctx: HostContext, sessionId: string, clientCwd?: string): Promise<string> {
  const session = ctx.sessions.get(sessionId)
  if (session) {
    const live = ctx.get('workingDirectory')?.get(session) ?? session.header.cwd
    if (live && live.trim() !== '') return live
  }
  try {
    const persisted = await ctx.get('sessionPersistence')?.stat?.(sessionId)
    if (persisted?.header?.cwd) return persisted.header.cwd
  } catch {
    // fallback
  }
  if (clientCwd && clientCwd.trim() !== '') return clientCwd
  return process.cwd()
}

function createFence(ctx: HostContext): (req: HostHttpRequest) => boolean {
  const admitted = (verdict: unknown): boolean =>
    !(verdict !== null && typeof verdict === 'object' && 'rejection' in verdict)

  let admitThroughProvider: ((req: HostHttpRequest) => boolean) | undefined
  ctx.inject(['connection.authentication'], (providerCtx) => {
    const connection = (providerCtx as HostContext).connection
    if (typeof connection?.admit === 'function') {
      admitThroughProvider = (req) => admitted(connection.admit!(req))
    }
  })

  return (req: HostHttpRequest): boolean => {
    const connection = ctx.connection
    if (typeof connection.requestRejection === 'function') {
      return connection.requestRejection(req) === undefined
    }
    if (admitThroughProvider) return admitThroughProvider(req)
    if (typeof connection.admit === 'function') {
      return admitted(connection.admit(req))
    }
    return false
  }
}

export function apply(ctx: HostContext): void {
  const fence = createFence(ctx)
  const templateStore = new TemplateStore(ctx.profileContext?.home)

  // Register DSH Agent tools
  let toolsDisposer: (() => void) | undefined
  let disposed = false
  void registerDocxPolisherTools(ctx, templateStore, (sid) => resolveSessionCwd(ctx, sid)).then((d) => {
    if (disposed) d()
    else toolsDisposer = d
  }).catch((err: unknown) => {
    ctx.logger?.warn?.('docx-polisher: failed to register agent tools: %s', String(err))
  })
  ctx.effect(() => () => {
    disposed = true
    toolsDisposer?.()
  })

  // Binary GET route for previewing any .docx (including freshly generated *_optimized.docx)
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/docx-polisher/file',
    handler: async (req, res) => {
      if (!fence(req)) {
        writeJson(res, 403, { ok: false, error: 'forbidden' })
        return
      }
      if (req.method !== 'GET') {
        writeJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      try {
        const url = new URL(req.url ?? '/', 'http://dsh.internal')
        const sessionId = url.searchParams.get('sessionId') ?? ''
        const rawPath = url.searchParams.get('path') ?? ''
        const clientCwd = url.searchParams.get('cwd') ?? undefined
        if (!rawPath) throw new Error('缺少 path 参数')
        const cwd = await resolveSessionCwd(ctx, sessionId, clientCwd)
        const target = resolveDocxPath(cwd, rawPath)
        const info = await stat(target)
        if (!info.isFile()) throw new Error('目标路径不是文件')
        const bytes = await readFile(target)
        res.writeHead(200, {
          'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
          'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(basename(target))}`,
        })
        res.end(bytes)
      } catch (err) {
        writeJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) })
      }
    },
  }))

  // In-memory ORIGINAL preview route: strips Track Changes (<w:ins>) and restores <w:del>
  // so side-by-side left pane renders 100% authentic pre-revision Word layout via docx-preview!
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/docx-polisher/preview-original',
    handler: async (req, res) => {
      if (!fence(req)) {
        writeJson(res, 403, { ok: false, error: 'forbidden' })
        return
      }
      if (req.method !== 'POST') {
        writeJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      try {
        const body = await readJsonBody(req)
        const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
        const clientCwd = typeof body.cwd === 'string' ? body.cwd : undefined
        const sourcePath = typeof body.sourcePath === 'string' ? body.sourcePath : ''
        if (!sourcePath) throw new Error('缺少 sourcePath')
        const cwd = await resolveSessionCwd(ctx, sessionId, clientCwd)
        const fullPath = resolveDocxPath(cwd, sourcePath)
        const buf = await readFile(fullPath)
        const cleanOrig = await revertTrackedChangesToOriginalBuffer(buf)
        res.writeHead(200, {
          'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'cache-control': 'no-store',
        })
        res.end(cleanOrig)
      } catch (err) {
        writeJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) })
      }
    },
  }))

  // In-memory Track Changes preview route: renders staged AI drafts into a transient .docx stream
  // (without touching disk) so docx-preview renders 100% authentic Word fonts, margins & line spacing with Track Changes!
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/docx-polisher/preview-drafts',
    handler: async (req, res) => {
      if (!fence(req)) {
        writeJson(res, 403, { ok: false, error: 'forbidden' })
        return
      }
      if (req.method !== 'POST') {
        writeJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      try {
        const body = await readJsonBody(req)
        const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
        const clientCwd = typeof body.cwd === 'string' ? body.cwd : undefined
        const sourcePath = typeof body.sourcePath === 'string' ? body.sourcePath : ''
        const templateId = typeof body.templateId === 'string' ? body.templateId : undefined
        const suggestions = Array.isArray(body.suggestions) ? (body.suggestions as ApplyChangesRequest['suggestions']) : []
        if (!sourcePath) throw new Error('缺少 sourcePath')
        const cwd = await resolveSessionCwd(ctx, sessionId, clientCwd)
        const fullPath = resolveDocxPath(cwd, sourcePath)
        const buf = await readFile(fullPath)
        if (!suggestions || suggestions.length === 0) {
          res.writeHead(200, {
            'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'cache-control': 'no-store',
          })
          res.end(buf)
          return
        }
        const tpl = await templateStore.get(templateId)
        const result = await applyDocxFixesAndEdits(buf, {
          template: tpl,
          applyFormatFixes: false,
          suggestions,
          outputMode: 'track-changes',
          addFormatComments: false,
          authorName: tpl.output.authorName,
          outputFilePathForReport: fullPath,
        })
        res.writeHead(200, {
          'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'cache-control': 'no-store',
        })
        res.end(result.buffer)
      } catch (err) {
        writeJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) })
      }
    },
  }))

  // JSON RPC API under /docx-polisher/api/<method>
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: '/docx-polisher/api',
    handler: async (req, res) => {
      if (!fence(req)) {
        writeJson(res, 403, { ok: false, error: 'forbidden' })
        return
      }
      if (req.method !== 'POST') {
        writeJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      const pathname = new URL(req.url ?? '/', 'http://dsh.internal').pathname
      const method = pathname.startsWith('/docx-polisher/api/') ? pathname.slice('/docx-polisher/api/'.length) : ''

      try {
        const body = await readJsonBody(req)

        if (method === 'templates.list') {
          writeJson(res, 200, { ok: true, data: await templateStore.list() })
          return
        }

        if (method === 'templates.save') {
          const tpl = body.template as FormatTemplate | undefined
          if (!tpl || typeof tpl !== 'object') throw new Error('缺少 template 对象')
          const saved = await templateStore.save(tpl)
          if (body.setActive === true) await templateStore.setActive(saved.id)
          writeJson(res, 200, { ok: true, data: saved })
          return
        }

        if (method === 'templates.reset') {
          const id = typeof body.id === 'string' ? body.id : ''
          if (!id) throw new Error('缺少模板 id')
          const reset = await templateStore.resetBuiltin(id)
          writeJson(res, 200, { ok: true, data: reset })
          return
        }

        if (method === 'templates.delete') {
          const id = typeof body.id === 'string' ? body.id : ''
          if (!id) throw new Error('缺少模板 id')
          await templateStore.remove(id)
          writeJson(res, 200, { ok: true, data: { deleted: id } })
          return
        }

        if (method === 'templates.setActive') {
          const id = typeof body.id === 'string' ? body.id : ''
          if (!id) throw new Error('缺少模板 id')
          await templateStore.setActive(id)
          writeJson(res, 200, { ok: true, data: { activeTemplateId: id } })
          return
        }

        if (method === 'templates.extractFromDocx') {
          const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
          const clientCwd = typeof body.cwd === 'string' ? body.cwd : undefined
          const rawPath = typeof body.path === 'string' ? body.path : ''
          const templateName = typeof body.name === 'string' ? body.name : ''
          if (!rawPath) throw new Error('缺少参考文档 path')
          const cwd = await resolveSessionCwd(ctx, sessionId, clientCwd)
          const fullPath = resolveDocxPath(cwd, rawPath)
          const buf = await readFile(fullPath)
          const extracted = await extractTemplateFromDocx(buf, templateName || `${basename(fullPath, '.docx')} 规范`)
          const saved = await templateStore.save(extracted)
          await templateStore.setActive(saved.id)
          writeJson(res, 200, { ok: true, data: saved })
          return
        }

        if (method === 'doc.inspect') {
          const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
          const clientCwd = typeof body.cwd === 'string' ? body.cwd : undefined
          const rawPath = typeof body.path === 'string' ? body.path : ''
          const templateId = typeof body.templateId === 'string' ? body.templateId : undefined
          if (!rawPath) throw new Error('缺少文档 path')
          const cwd = await resolveSessionCwd(ctx, sessionId, clientCwd)
          const fullPath = resolveDocxPath(cwd, rawPath)
          const buf = await readFile(fullPath)
          const tpl = await templateStore.get(templateId)
          const report = await inspectDocxBuffer(buf, fullPath, tpl)
          writeJson(res, 200, { ok: true, data: report })
          return
        }

        if (method === 'doc.apply') {
          const reqPayload = body as unknown as ApplyChangesRequest
          if (!reqPayload.sourcePath) throw new Error('缺少 sourcePath')
          const cwd = await resolveSessionCwd(ctx, reqPayload.sessionId ?? '', reqPayload.cwd)
          const sourceFull = resolveDocxPath(cwd, reqPayload.sourcePath)
          const outFull = reqPayload.outputPath
            ? resolveDocxPath(cwd, reqPayload.outputPath)
            : defaultOptimizedPathOf(sourceFull)
          const tpl = reqPayload.templateOverride ?? await templateStore.get(reqPayload.templateId)
          const buf = await readFile(sourceFull)
          const result = await applyDocxFixesAndEdits(buf, {
            template: tpl,
            applyFormatFixes: reqPayload.applyFormatFixes === true,
            fixCategories: reqPayload.fixCategories,
            suggestions: reqPayload.suggestions,
            outputMode: reqPayload.outputMode ?? tpl.output.defaultMode,
            addFormatComments: reqPayload.addFormatComments ?? tpl.output.addFormatComments,
            authorName: reqPayload.authorName ?? tpl.output.authorName,
            outputFilePathForReport: outFull,
          })
          await writeFile(outFull, result.buffer)
          writeJson(res, 200, {
            ok: true,
            data: {
              outputPath: outFull,
              formatFixesApplied: result.formatFixesApplied,
              contentEditsApplied: result.contentEditsApplied,
              commentsAdded: result.commentsAdded,
              inspectAfter: result.inspectAfter,
            },
          })
          return
        }

        if (method === 'doc.optimizeSelection') {
          const reqPayload = body as unknown as SelectionAiRequest
          if (!reqPayload.path || !reqPayload.selectedText) {
            throw new Error('缺少 path 或 selectedText')
          }
          const cwd = await resolveSessionCwd(ctx, reqPayload.sessionId ?? '', reqPayload.cwd)
          const fullPath = resolveDocxPath(cwd, reqPayload.path)
          const tpl = await templateStore.get(reqPayload.templateId)
          const buf = await readFile(fullPath)
          const report = await inspectDocxBuffer(buf, fullPath, tpl)
          const aiRes = await runSelectionAi(ctx, {
            sessionId: reqPayload.sessionId ?? '',
            paragraphs: report.paragraphs,
            template: tpl,
            mode: reqPayload.mode ?? 'polish',
            selectedText: reqPayload.selectedText,
            paragraphIndex: reqPayload.paragraphIndex,
            contextBefore: reqPayload.contextBefore,
            contextAfter: reqPayload.contextAfter,
            customInstruction: reqPayload.customInstruction,
          })
          writeJson(res, 200, { ok: true, data: aiRes })
          return
        }

        if (method === 'doc.optimizeDocument') {
          const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
          const clientCwd = typeof body.cwd === 'string' ? body.cwd : undefined
          const rawPath = typeof body.path === 'string' ? body.path : ''
          const templateId = typeof body.templateId === 'string' ? body.templateId : undefined
          const mode = (typeof body.mode === 'string' ? body.mode : 'polish') as OptimizeMode
          const customInstruction = typeof body.customInstruction === 'string' ? body.customInstruction : undefined
          if (!rawPath) throw new Error('缺少文档 path')
          const cwd = await resolveSessionCwd(ctx, sessionId, clientCwd)
          const fullPath = resolveDocxPath(cwd, rawPath)
          const tpl = await templateStore.get(templateId)
          const buf = await readFile(fullPath)
          const report = await inspectDocxBuffer(buf, fullPath, tpl)
          const aiRes = await runDocumentAiOptimize(ctx, {
            sessionId,
            paragraphs: report.paragraphs,
            template: tpl,
            mode,
            customInstruction,
          })
          writeJson(res, 200, { ok: true, data: aiRes })
          return
        }

        writeJson(res, 404, { ok: false, error: `未知接口: ${method}` })
      } catch (err) {
        writeJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) })
      }
    },
  }))
}
