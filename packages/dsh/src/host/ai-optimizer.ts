import {
  extractJsonObject,
  extractSuggestionsTolerant,
  locateSelectionParagraph,
  runDocumentAiOptimizeWithInvoker,
  runSelectionAiWithInvoker,
  splitParagraphBatches,
  type FormatTemplate,
  type LlmInvoker,
  type OptimizeMode,
  type ParagraphSuggestion,
  type ParsedParagraph,
  type SelectionAiResponse,
} from '@docx-polisher/core'
import type { HostContext, HostLlmService } from './types.ts'

export {
  extractJsonObject,
  extractSuggestionsTolerant,
  locateSelectionParagraph,
  splitParagraphBatches,
}

export interface ModelRoute {
  provider: string
  model: string
}

function firstString(...values: readonly unknown[]): string {
  for (const v of values) {
    if (typeof v === 'string' && v.trim() !== '') return v.trim()
  }
  return ''
}

function resolveConversationModelRoute(ctx: HostContext, sessionId: string): ModelRoute | undefined {
  const agents = ctx.get('agents') as HostContext['agents'] | undefined
  const opts = agents?.get(sessionId)?.options
  if (opts && typeof opts.provider === 'string' && opts.provider && typeof opts.model === 'string' && opts.model) {
    return { provider: opts.provider, model: opts.model }
  }
  const events = ctx.sessions.get(sessionId)?.snapshotEvents()
  if (events) {
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i]
      if (!ev || ev.type !== 'request/header' || !ev.data) continue
      const provider = firstString(ev.data.provider)
      const model = firstString(ev.data.model)
      if (provider && model) return { provider, model }
    }
  }
  const defaultSvc = ctx.get('agentDefaultModel') as HostContext['agentDefaultModel'] | undefined
  const sel = defaultSvc?.currentSelection()
  if (sel && typeof sel === 'object') {
    const rec = sel as Record<string, unknown>
    const provider = firstString(rec.provider)
    const model = firstString(rec.model)
    if (provider && model) return { provider, model }
  }
  return undefined
}

const REASONING_ORDER = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const

async function resolveLowestEffort(llm: HostLlmService, route: ModelRoute): Promise<string | undefined> {
  if (typeof llm.resolveModelInfo !== 'function') return undefined
  try {
    const info = await llm.resolveModelInfo(route.provider, route.model) as {
      reasoning?: { efforts?: Array<{ id?: unknown }> }
    } | undefined
    const efforts = info?.reasoning?.efforts
    if (!Array.isArray(efforts) || efforts.length === 0) return undefined
    let best: string | undefined
    let bestRank = Number.POSITIVE_INFINITY
    for (const item of efforts) {
      const id = typeof item?.id === 'string' ? item.id : ''
      if (!id) continue
      const rank = (REASONING_ORDER as readonly string[]).indexOf(id)
      if (rank >= 0 && rank < bestRank) {
        best = id
        bestRank = rank
      }
    }
    return best ?? (typeof efforts[0]?.id === 'string' ? efforts[0].id : undefined)
  } catch {
    return undefined
  }
}

function extractTextFromChunk(chunk: unknown): string {
  if (!chunk || typeof chunk !== 'object') return ''
  const rec = chunk as Record<string, unknown>
  if (rec.type === 'text_delta' && typeof rec.delta === 'string') return rec.delta
  if (rec.type === 'content_block_delta') {
    const delta = rec.delta as Record<string, unknown> | undefined
    if (delta && delta.type === 'text_delta' && typeof delta.text === 'string') return delta.text
    if (delta && typeof delta.delta === 'string') return delta.delta
  }
  if (typeof rec.text === 'string' && rec.type !== 'thinking_delta') return rec.text
  return ''
}

export async function invokeHarnessLlm(
  ctx: HostContext,
  sessionId: string,
  system: string,
  user: string,
  maxTokens = 2048,
): Promise<{ text: string; route: ModelRoute }> {
  const llm = ctx.get('llm') as HostLlmService | undefined
  if (!llm || typeof llm.stream !== 'function') {
    throw new Error('当前 DSH 宿主未挂载 LLM 服务（ctx.llm 不可用）')
  }
  const route = resolveConversationModelRoute(ctx, sessionId)
  if (!route) {
    throw new Error('未能解析当前会话或默认模型路由，请先在 DeepSeek Harness 设置中配置可用模型')
  }

  let messageObj: unknown = {
    role: 'user',
    content: [{ type: 'text', text: user }],
    source: { kind: 'plugin:docx-polisher' },
  }
  type DshBlock = { type?: string; text?: string }
  type DshAssembler = {
    push(chunk: unknown): void
    blocks?(): readonly DshBlock[]
    finalize?(): readonly DshBlock[]
    finish?: { kind?: unknown }
  }
  let assembler: DshAssembler | undefined

  try {
    const dshLlm = await import('@deepseek-ai/dsh-llm' as string) as {
      createUserMessage?: (opts: unknown) => unknown
      BlockAssembler?: new () => DshAssembler
    }
    if (typeof dshLlm.createUserMessage === 'function') {
      messageObj = dshLlm.createUserMessage({
        content: [{ type: 'text', text: user }],
        source: { kind: 'plugin:docx-polisher' },
      })
    }
    if (typeof dshLlm.BlockAssembler === 'function') {
      assembler = new dshLlm.BlockAssembler()
    }
  } catch {
    // Standalone / unit-test runtime without @deepseek-ai/dsh-llm installed
  }

  const effort = await resolveLowestEffort(llm, route)
  let fallbackText = ''

  for await (const chunk of llm.stream({
    provider: route.provider,
    model: route.model,
    messages: [messageObj],
    system,
    maxTokens,
    signal: AbortSignal.timeout(90_000),
    ...(effort ? { reasoningEffort: effort } : {}),
  })) {
    if (assembler) {
      assembler.push(chunk)
    }
    fallbackText += extractTextFromChunk(chunk)
  }

  const assembledBlocks = typeof assembler?.blocks === 'function'
    ? assembler.blocks()
    : typeof assembler?.finalize === 'function'
      ? assembler.finalize()
      : undefined

  const text = (assembledBlocks
    ? assembledBlocks
      .filter(b => b.type === 'text' && typeof b.text === 'string')
      .map(b => b.text!)
      .join('')
    : fallbackText
  ).trim()

  if (!text) {
    const finishKind = typeof assembler?.finish?.kind === 'string' ? assembler.finish.kind : 'unknown'
    throw new Error(`模型返回内容为空（finish=${finishKind}），请重试或检查模型配置`)
  }

  return { text, route }
}

function createHarnessInvoker(ctx: HostContext, sessionId: string): LlmInvoker {
  return async ({ system, user, maxTokens }) => {
    const { text, route } = await invokeHarnessLlm(ctx, sessionId, system, user, maxTokens)
    return { text, provider: route.provider, model: route.model }
  }
}

export async function runSelectionAi(
  ctx: HostContext,
  params: {
    sessionId: string
    paragraphs: readonly ParsedParagraph[]
    template: FormatTemplate
    mode: OptimizeMode
    selectedText: string
    paragraphIndex?: number
    contextBefore?: string
    contextAfter?: string
    customInstruction?: string
  },
): Promise<SelectionAiResponse> {
  return runSelectionAiWithInvoker(createHarnessInvoker(ctx, params.sessionId), params)
}

export async function runDocumentAiOptimize(
  ctx: HostContext,
  params: {
    sessionId: string
    paragraphs: readonly ParsedParagraph[]
    template: FormatTemplate
    mode: OptimizeMode
    customInstruction?: string
  },
): Promise<{
  suggestions: ParagraphSuggestion[]
  provider: string
  model: string
  analyzedParagraphs: number
  batchCount: number
}> {
  return runDocumentAiOptimizeWithInvoker(createHarnessInvoker(ctx, params.sessionId), params)
}
