import { readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, isAbsolute, join, resolve } from 'node:path'
import type { ContentSuggestionEdit } from '../ooxml/gbt9704-fixer.ts'
import { applyDocxFixesAndEdits } from '../ooxml/gbt9704-fixer.ts'
import { inspectDocxBuffer } from '../ooxml/gbt9704-rules.ts'
import type { TemplateStore } from './template-store.ts'
import type { HostContext, HostToolRunContext } from './types.ts'

export function defaultOptimizedPathOf(sourcePath: string): string {
  const dir = dirname(sourcePath)
  const ext = extname(sourcePath) || '.docx'
  const base = basename(sourcePath, ext)
  if (base.endsWith('_optimized')) return sourcePath
  return join(dir, `${base}_optimized${ext}`)
}

function resolveDocPath(raw: string, cwd: string): string {
  return resolve(isAbsolute(raw) ? raw : join(cwd, raw))
}

async function wrapTool(spec: Record<string, unknown>): Promise<unknown> {
  try {
    const mod = await import('@deepseek-ai/dsh-tools' as string) as {
      defineTool?: (def: unknown) => unknown
    }
    if (typeof mod.defineTool === 'function') {
      return mod.defineTool(spec)
    }
  } catch {
    // Standalone test runtime fallback
  }
  return spec
}

export async function registerDocxPolisherTools(
  ctx: HostContext,
  templateStore: TemplateStore,
  resolveCwd: (sessionId: string) => Promise<string>,
): Promise<() => void> {
  const disposers: Array<() => void> = []

  const getCwd = async (exec: HostToolRunContext): Promise<string> => {
    const sid = exec.agent?.session?.id
    return sid ? resolveCwd(sid) : process.cwd()
  }

  // 1. docx_inspect
  const inspectTool = await wrapTool({
    name: 'docx_inspect',
    description:
      'Inspect a Word (.docx) document against a format compliance template (default: GB/T 9704 official Chinese document standard, or academic / business / custom template). Returns compliance score, page setup, structured diagnostics, existing comments, and indexed paragraphs.',
    parameters: {
      path: {
        type: 'string',
        required: true,
        description: 'Absolute or workspace-relative path to the .docx file.',
      },
      templateId: {
        type: 'string',
        description: 'Optional template id: "gbt9704", "academic", "business", or a saved custom template id. Defaults to the active template.',
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: {} },
      render: (_args: unknown, value: unknown) => {
        const res = value as {
          filePath: string
          templateName: string
          score: number
          summary: { errorCount: number; warningCount: number; totalParagraphs: number }
          diagnostics: Array<{ severity: string; title: string; message: string }>
        }
        const topIssues = (res.diagnostics ?? [])
          .slice(0, 8)
          .map(d => `- [${d.severity}] ${d.title}: ${d.message}`)
          .join('\n')
        return [{
          type: 'text',
          text: `《${basename(res.filePath)}》规范体检完成（模板：${res.templateName}）\n合规评分：${res.score}/100 | 段落数：${res.summary.totalParagraphs} | 错误：${res.summary.errorCount} | 警告：${res.summary.warningCount}\n${topIssues || '未发现明显格式问题。'}`,
        }]
      },
    },
    execute: async (args: { path: string; templateId?: string }, exec: HostToolRunContext) => {
      exec.signal.throwIfAborted()
      const cwd = await getCwd(exec)
      const fullPath = resolveDocPath(args.path, cwd)
      const buf = await readFile(fullPath)
      const tpl = await templateStore.get(args.templateId)
      return inspectDocxBuffer(buf, fullPath, tpl)
    },
  })
  disposers.push(ctx.tools.register(inspectTool))

  // 2. docx_format
  const formatTool = await wrapTool({
    name: 'docx_format',
    description:
      'Format a Word (.docx) document to conform to the selected template (default GB/T 9704). Writes a new copy (*_optimized.docx by default) without overwriting the original, optionally recording Word Track Changes and Comments explaining the format corrections.',
    parameters: {
      path: {
        type: 'string',
        required: true,
        description: 'Absolute or workspace-relative path to the source .docx file.',
      },
      outputPath: {
        type: 'string',
        description: 'Optional output .docx path. Defaults to sibling *_optimized.docx.',
      },
      templateId: {
        type: 'string',
        description: 'Optional template id ("gbt9704", "academic", "business", or custom).',
      },
      outputMode: {
        type: 'string',
        description: '"track-changes" (default) or "clean".',
      },
      addFormatComments: {
        type: 'boolean',
        description: 'Whether to attach Word comments explaining format fixes.',
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: {} },
      render: (_args: unknown, value: unknown) => {
        const res = value as {
          outputPath: string
          formatFixesApplied: number
          commentsAdded: number
          inspectAfter: { score: number }
        }
        return [{
          type: 'text',
          text: `格式规范化完成：已输出至 ${res.outputPath}\n修复项：${res.formatFixesApplied} | 批注：${res.commentsAdded} | 修复后合规评分：${res.inspectAfter.score}/100`,
        }]
      },
    },
    execute: async (
      args: {
        path: string
        outputPath?: string
        templateId?: string
        outputMode?: 'track-changes' | 'clean'
        addFormatComments?: boolean
      },
      exec: HostToolRunContext,
    ) => {
      exec.signal.throwIfAborted()
      const cwd = await getCwd(exec)
      const sourcePath = resolveDocPath(args.path, cwd)
      const outPath = args.outputPath ? resolveDocPath(args.outputPath, cwd) : defaultOptimizedPathOf(sourcePath)
      const tpl = await templateStore.get(args.templateId)
      const buf = await readFile(sourcePath)
      const result = await applyDocxFixesAndEdits(buf, {
        template: tpl,
        applyFormatFixes: true,
        outputMode: args.outputMode ?? tpl.output.defaultMode,
        addFormatComments: args.addFormatComments ?? tpl.output.addFormatComments,
        outputFilePathForReport: outPath,
      })
      await writeFile(outPath, result.buffer)
      return {
        outputPath: outPath,
        formatFixesApplied: result.formatFixesApplied,
        contentEditsApplied: result.contentEditsApplied,
        commentsAdded: result.commentsAdded,
        inspectAfter: result.inspectAfter,
      }
    },
  })
  disposers.push(ctx.tools.register(formatTool))

  // 3. docx_optimize
  const optimizeTool = await wrapTool({
    name: 'docx_optimize',
    description:
      'Apply paragraph or selection-span content optimizations, proofreading edits, or verification comments to a Word (.docx) document as Word Track Changes (<w:del>/<w:ins>) and Comments (comments.xml), writing to *_optimized.docx by default. Can optionally also apply format standardization in the same pass.',
    parameters: {
      path: {
        type: 'string',
        required: true,
        description: 'Absolute or workspace-relative path to the source .docx file.',
      },
      outputPath: {
        type: 'string',
        description: 'Optional output .docx path. Defaults to sibling *_optimized.docx.',
      },
      templateId: {
        type: 'string',
        description: 'Optional template id for formatting and author defaults.',
      },
      applyFormatFixes: {
        type: 'boolean',
        description: 'Whether to also apply template format rules (default false).',
      },
      outputMode: {
        type: 'string',
        description: '"track-changes" (default) or "clean".',
      },
      edits: {
        type: 'array',
        required: true,
        description:
          'List of edits: [{ paragraphIndex: number, targetSpan?: string, originalText: string, suggestedText: string, reason?: string, action?: "track-changes"|"comment-only"|"replace" }].',
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: {} },
      render: (_args: unknown, value: unknown) => {
        const res = value as {
          outputPath: string
          contentEditsApplied: number
          commentsAdded: number
          formatFixesApplied: number
        }
        return [{
          type: 'text',
          text: `内容优化已写入：${res.outputPath}\n正文修订/替换：${res.contentEditsApplied} 处 | 批注：${res.commentsAdded} 条 | 格式修复：${res.formatFixesApplied} 项`,
        }]
      },
    },
    execute: async (
      args: {
        path: string
        outputPath?: string
        templateId?: string
        applyFormatFixes?: boolean
        outputMode?: 'track-changes' | 'clean'
        edits: Array<{
          paragraphIndex: number
          targetSpan?: string
          originalText?: string
          suggestedText: string
          reason?: string
          action?: 'track-changes' | 'comment-only' | 'replace'
        }>
      },
      exec: HostToolRunContext,
    ) => {
      exec.signal.throwIfAborted()
      const cwd = await getCwd(exec)
      const sourcePath = resolveDocPath(args.path, cwd)
      const outPath = args.outputPath ? resolveDocPath(args.outputPath, cwd) : defaultOptimizedPathOf(sourcePath)
      const tpl = await templateStore.get(args.templateId)
      const buf = await readFile(sourcePath)

      const suggestions: ContentSuggestionEdit[] = (args.edits ?? []).map(e => ({
        paragraphIndex: e.paragraphIndex,
        targetSpan: e.targetSpan,
        originalText: e.originalText ?? '',
        suggestedText: e.suggestedText,
        reason: e.reason,
        action: e.action ?? (args.outputMode === 'clean' ? 'replace' : 'track-changes'),
      }))

      const result = await applyDocxFixesAndEdits(buf, {
        template: tpl,
        applyFormatFixes: args.applyFormatFixes === true,
        suggestions,
        outputMode: args.outputMode ?? tpl.output.defaultMode,
        addFormatComments: tpl.output.addFormatComments,
        outputFilePathForReport: outPath,
      })
      await writeFile(outPath, result.buffer)
      return {
        outputPath: outPath,
        formatFixesApplied: result.formatFixesApplied,
        contentEditsApplied: result.contentEditsApplied,
        commentsAdded: result.commentsAdded,
        inspectAfter: result.inspectAfter,
      }
    },
  })
  disposers.push(ctx.tools.register(optimizeTool))

  return () => {
    for (const d of disposers) {
      try {
        d()
      } catch {
        // ignore teardown errors
      }
    }
  }
}
