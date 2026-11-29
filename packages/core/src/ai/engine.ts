import type {
  FormatTemplate,
  LlmInvoker,
  OptimizeMode,
  ParagraphSuggestion,
  ParsedParagraph,
  SelectionAiResponse,
} from '../types.ts'

function sanitizeJsonText(raw: string): string {
  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw)
  const unwrapped = fenceMatch
    ? fenceMatch[1]!.trim()
    : raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim()

  let out = ''
  let inString = false
  let escaped = false
  for (let i = 0; i < unwrapped.length; i++) {
    const ch = unwrapped[i]!
    if (inString) {
      if (escaped) {
        out += ch
        escaped = false
      } else if (ch === '\\') {
        out += ch
        escaped = true
      } else if (ch === '"') {
        inString = false
        out += ch
      } else if (ch === '\n') {
        out += '\\n'
      } else if (ch === '\r') {
        out += '\\r'
      } else if (ch === '\t') {
        out += '\\t'
      } else {
        out += ch
      }
    } else {
      if (ch === '"') inString = true
      out += ch
    }
  }
  return out.replace(/,\s*([}\]])/g, '$1')
}

export function extractJsonObject<T>(raw: string): T {
  const sanitized = sanitizeJsonText(raw)
  const firstBrace = sanitized.indexOf('{')
  const lastBrace = sanitized.lastIndexOf('}')
  const slice = firstBrace >= 0 && lastBrace > firstBrace
    ? sanitized.slice(firstBrace, lastBrace + 1)
    : firstBrace >= 0
      ? sanitized.slice(firstBrace)
      : sanitized
  return JSON.parse(slice) as T
}

export interface RawSuggestionItem {
  paragraphIndex?: unknown
  suggestedText?: unknown
  reason?: unknown
  findings?: unknown
  commentOnly?: unknown
}

/**
 * Tolerantly parse `{ "suggestions": [...] }` even when the LLM output is truncated
 * mid-array or has a malformed tail element. Recovers every complete object in the array.
 */
export function extractSuggestionsTolerant(raw: string): RawSuggestionItem[] {
  try {
    const parsed = extractJsonObject<{ suggestions?: RawSuggestionItem[] }>(raw)
    if (Array.isArray(parsed.suggestions)) return parsed.suggestions
  } catch {
    // Fall through to object-by-object recovery
  }

  const sanitized = sanitizeJsonText(raw)
  const arrStart = sanitized.indexOf('[')
  if (arrStart < 0) return []

  const items: RawSuggestionItem[] = []
  let depth = 0
  let inString = false
  let escaped = false
  let objStart = -1

  for (let i = arrStart + 1; i < sanitized.length; i++) {
    const ch = sanitized[i]!
    if (inString) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }
    if (ch === '"') {
      inString = true
    } else if (ch === '{') {
      if (depth === 0) objStart = i
      depth++
    } else if (ch === '}') {
      depth--
      if (depth === 0 && objStart >= 0) {
        const candidate = sanitized.slice(objStart, i + 1).replace(/,\s*([}\]])/g, '$1')
        try {
          const obj = JSON.parse(candidate) as RawSuggestionItem
          if (obj && typeof obj === 'object' && typeof obj.paragraphIndex === 'number') {
            items.push(obj)
          }
        } catch {
          // Skip broken item and continue recovering valid items
        }
        objStart = -1
      }
    } else if (ch === ']' && depth === 0) {
      break
    }
  }

  return items
}

export function styleGuideForTemplate(template: FormatTemplate): string {
  if (template.category === 'govdoc') {
    return '党政机关公文规范（GB/T 9704）：语体庄重准确、简明扼要、逻辑严密，杜绝口语化与模糊表述，规范使用公文专用词、序数与全角中文标点。'
  }
  if (template.category === 'academic') {
    return '学术论文规范：表达客观严谨、术语准确、论证清晰、杜绝主观臆断与口语表达。'
  }
  return '现代专业文档规范：条理清晰、重点突出、表达精炼准确、无错别字与语病。'
}

export function locateSelectionParagraph(
  paragraphs: readonly ParsedParagraph[],
  selectedText: string,
  hintParagraphIndex?: number,
  contextBefore?: string,
  contextAfter?: string,
): { paragraphIndex: number; matchedSpan: string; originalParagraph: string } {
  const needle = selectedText.trim()
  if (!needle) {
    throw new Error('划选内容不能为空')
  }

  if (hintParagraphIndex !== undefined) {
    const hinted = paragraphs[hintParagraphIndex]
    if (hinted && hinted.text.includes(needle)) {
      return { paragraphIndex: hinted.index, matchedSpan: needle, originalParagraph: hinted.text }
    }
  }

  const candidates = paragraphs.filter(p => p.text.includes(needle))
  if (candidates.length === 1) {
    const p = candidates[0]!
    return { paragraphIndex: p.index, matchedSpan: needle, originalParagraph: p.text }
  }
  if (candidates.length > 1) {
    const beforeHint = (contextBefore ?? '').trim().slice(-16)
    const afterHint = (contextAfter ?? '').trim().slice(0, 16)
    let best = candidates[0]!
    let bestScore = -1
    for (const c of candidates) {
      let score = 0
      if (beforeHint && c.text.includes(beforeHint)) score += 2
      if (afterHint && c.text.includes(afterHint)) score += 2
      if (hintParagraphIndex !== undefined) {
        score -= Math.abs(c.index - hintParagraphIndex) * 0.01
      }
      if (score > bestScore) {
        bestScore = score
        best = c
      }
    }
    return { paragraphIndex: best.index, matchedSpan: needle, originalParagraph: best.text }
  }

  const compactNeedle = needle.replace(/\s+/g, '')
  for (const p of paragraphs) {
    const compactPara = p.text.replace(/\s+/g, '')
    const idx = compactPara.indexOf(compactNeedle)
    if (idx >= 0) {
      let nonWs = 0
      let start = 0
      let end = p.text.length
      for (let i = 0; i < p.text.length; i++) {
        if (!/\s/.test(p.text[i]!)) {
          if (nonWs === idx) start = i
          nonWs++
          if (nonWs === idx + compactNeedle.length) {
            end = i + 1
            break
          }
        }
      }
      return {
        paragraphIndex: p.index,
        matchedSpan: p.text.slice(start, end),
        originalParagraph: p.text,
      }
    }
  }

  throw new Error('未能在文档正文段落中精确定位到划选文本，请重新划选正文片段后重试')
}

export interface SelectionAiEngineParams {
  paragraphs: readonly ParsedParagraph[]
  template: FormatTemplate
  mode: OptimizeMode
  selectedText: string
  paragraphIndex?: number
  contextBefore?: string
  contextAfter?: string
  customInstruction?: string
  signal?: AbortSignal
}

export async function runSelectionAiWithInvoker(
  invokeLlm: LlmInvoker,
  params: SelectionAiEngineParams,
): Promise<SelectionAiResponse> {
  const located = locateSelectionParagraph(
    params.paragraphs,
    params.selectedText,
    params.paragraphIndex,
    params.contextBefore,
    params.contextAfter,
  )

  const prevPara = params.paragraphs[located.paragraphIndex - 1]?.text ?? ''
  const nextPara = params.paragraphs[located.paragraphIndex + 1]?.text ?? ''

  const modeDirective: Record<OptimizeMode, string> = {
    polish: '任务：对划选片段进行高质量润色改写。保持原意不变，去除口语化与冗余，使其高度符合目标文档语体与庄重流畅度。',
    verify: '任务：对划选片段进行严谨核实与风险排查。重点核查：前后文逻辑一致性、时间/数字/称谓/公文要素是否准确、政策法规/术语表述是否存在歧义或存疑处。绝不编造事实；若需人工确认请明确列出核查要点。仅在发现明确错误时给出改写建议，否则 suggestedText 保持与原文一致。',
    proofread: '任务：对划选片段进行逐字精校。排查错别字、形近字、多字漏字、标点错误、语法病句与词语搭配不当，给出最小必要修正。',
    custom: `任务：严格按照用户自定义指令修改或审查划选片段。用户指令：${params.customInstruction?.trim() || '优化表达'}`,
  }

  const system = [
    '你是资深中文公文与专业文档审校专家。',
    `当前文档模板规范：${styleGuideForTemplate(params.template)}`,
    modeDirective[params.mode],
    '必须只返回一个合法 JSON 对象，不要包含额外解释或 Markdown 围栏。中文引号请使用全角“”，避免在字符串值内使用未转义的英文双引号。字段如下：',
    '{"suggestedText": "仅针对划选片段的修改后文本（如无需修改则原样返回）", "reason": "一句话总结修改理由或核实结论（适合直接写入 Word 批注）", "findings": ["逐条列出发现的问题或核实要点，无则空数组"]}',
  ].join('\n')

  const user = [
    `【上一段参考】${prevPara || '（无）'}`,
    `【当前完整段落（第 ${located.paragraphIndex + 1} 段）】${located.originalParagraph}`,
    `【下一段参考】${nextPara || '（无）'}`,
    `【用户划选的目标片段】${located.matchedSpan}`,
  ].join('\n\n')

  const res = await invokeLlm({ system, user, maxTokens: 1600, signal: params.signal })
  let parsed: { suggestedText?: string; reason?: string; findings?: unknown }
  try {
    parsed = extractJsonObject<{
      suggestedText?: string
      reason?: string
      findings?: unknown
    }>(res.text)
  } catch {
    parsed = {
      suggestedText: params.mode === 'verify' ? located.matchedSpan : res.text.trim(),
      reason: params.mode === 'verify' ? res.text.trim().slice(0, 300) : '已完成 AI 审校分析',
      findings: params.mode === 'verify' ? [res.text.trim()] : [],
    }
  }

  const suggestedText = typeof parsed.suggestedText === 'string' && parsed.suggestedText.trim() !== ''
    ? parsed.suggestedText
    : located.matchedSpan
  const reason = typeof parsed.reason === 'string' && parsed.reason.trim() !== ''
    ? parsed.reason.trim()
    : '已完成 AI 审校分析'
  const findings = Array.isArray(parsed.findings)
    ? parsed.findings.filter((x): x is string => typeof x === 'string' && x.trim() !== '')
    : []

  return {
    mode: params.mode,
    paragraphIndex: located.paragraphIndex,
    matchedSpan: located.matchedSpan,
    originalParagraph: located.originalParagraph,
    suggestedText,
    reason,
    findings,
    provider: res.provider,
    model: res.model,
  }
}

export function splitParagraphBatches(
  paragraphs: readonly ParsedParagraph[],
  maxPerBatch = 15,
  maxCharsPerBatch = 3500,
): ParsedParagraph[][] {
  const batches: ParsedParagraph[][] = []
  let current: ParsedParagraph[] = []
  let currentChars = 0

  for (const p of paragraphs) {
    const len = p.text.length + 24
    if (
      current.length > 0 &&
      (current.length >= maxPerBatch || currentChars + len > maxCharsPerBatch)
    ) {
      batches.push(current)
      current = []
      currentChars = 0
    }
    current.push(p)
    currentChars += len
  }
  if (current.length > 0) batches.push(current)
  return batches
}

export interface DocumentAiOptimizeEngineParams {
  paragraphs: readonly ParsedParagraph[]
  template: FormatTemplate
  mode: OptimizeMode
  customInstruction?: string
  concurrency?: number
  signal?: AbortSignal
  onProgress?: (completedBatches: number, totalBatches: number) => void
}

export interface DocumentAiOptimizeResult {
  suggestions: ParagraphSuggestion[]
  provider: string
  model: string
  analyzedParagraphs: number
  batchCount: number
}

export async function runDocumentAiOptimizeWithInvoker(
  invokeLlm: LlmInvoker,
  params: DocumentAiOptimizeEngineParams,
): Promise<DocumentAiOptimizeResult> {
  const targets = params.paragraphs.filter(
    p => p.role !== 'blank' && p.role !== 'date' && p.role !== 'signature' && p.text.trim().length >= 4,
  )

  if (targets.length === 0) {
    throw new Error('文档中没有可供 AI 优化的正文段落')
  }

  const modeDesc: Record<OptimizeMode, string> = {
    polish: '公文语体润色：去口语化、增强庄重感与条理性、精炼标题与表述。',
    verify: '逻辑与规范核实：检查前后矛盾、要素缺失、称谓与数据疑点，输出需核实意见（无需改原文时标 commentOnly: true）。',
    proofread: '全文校稿：排查错别字、错词、标点、病句与重复表达。',
    custom: `按用户要求优化：${params.customInstruction?.trim() || '全面优化'}`,
  }

  const system = [
    '你是资深中文党政公文与文档审校专家。',
    `模板规范：${styleGuideForTemplate(params.template)}`,
    `优化模式：${modeDesc[params.mode]}`,
    '仅返回有实质改进或风险提示的段落（表现良好的段落请跳过）。',
    '必须只返回一个合法 JSON 对象，不要输出 Markdown 代码块或其他说明；字符串内引号统一使用中文全角“”，不要使用未转义的英文双引号或真实换行：',
    '{"suggestions": [{"paragraphIndex": 0, "suggestedText": "修改后的整段文本", "reason": "简明修改或核实说明", "findings": ["要点1"], "commentOnly": false}]}',
  ].join('\n')

  const batches = splitParagraphBatches(targets, 15, 3500)
  const byIndex = new Map(params.paragraphs.map(p => [p.index, p]))
  const batchOutputs: RawSuggestionItem[][] = new Array(batches.length)
  let lastProvider = ''
  let lastModel = ''
  let completedBatches = 0

  params.onProgress?.(0, batches.length)

  const concurrency = Math.min(Math.max(1, params.concurrency ?? 3), batches.length)
  let cursor = 0
  const runWorker = async (): Promise<void> => {
    while (true) {
      const idx = cursor++
      if (idx >= batches.length) break
      if (params.signal?.aborted) {
        throw new Error('已取消全篇 AI 审阅')
      }
      const batch = batches[idx]!
      const prevContext = idx > 0 ? batches[idx - 1]![batches[idx - 1]!.length - 1] : undefined
      const header = prevContext
        ? `（文档第 ${idx + 1}/${batches.length} 批；紧接上文：${prevContext.text.slice(0, 60)}）\n`
        : `（文档第 ${idx + 1}/${batches.length} 批）\n`
      const user = header + batch.map(p => `[#${p.index}][${p.role}] ${p.text}`).join('\n')
      const res = await invokeLlm({ system, user, maxTokens: 4096, signal: params.signal })
      if (res.provider) lastProvider = res.provider
      if (res.model) lastModel = res.model
      batchOutputs[idx] = extractSuggestionsTolerant(res.text)
      completedBatches++
      params.onProgress?.(completedBatches, batches.length)
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => runWorker()))

  const suggestions: ParagraphSuggestion[] = []
  let seq = 1
  for (const rawItems of batchOutputs) {
    for (const item of rawItems ?? []) {
      if (typeof item.paragraphIndex !== 'number') continue
      const para = byIndex.get(item.paragraphIndex)
      if (!para) continue
      const suggestedText = typeof item.suggestedText === 'string' && item.suggestedText.trim() !== ''
        ? item.suggestedText
        : para.text
      const commentOnly = item.commentOnly === true || suggestedText === para.text
      const reason = typeof item.reason === 'string' && item.reason.trim() !== '' ? item.reason.trim() : 'AI 优化建议'
      const findings = Array.isArray(item.findings)
        ? item.findings.filter((x): x is string => typeof x === 'string' && x.trim() !== '')
        : undefined
      suggestions.push({
        id: `sug-${seq++}`,
        paragraphIndex: para.index,
        originalText: para.text,
        suggestedText,
        mode: params.mode,
        reason,
        findings,
        commentOnly,
      })
    }
  }

  return {
    suggestions,
    provider: lastProvider,
    model: lastModel,
    analyzedParagraphs: targets.length,
    batchCount: batches.length,
  }
}
