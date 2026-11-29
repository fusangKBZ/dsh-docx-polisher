import type {
  BasicTextIssueKind,
  ExtractedTitleItem,
  FormatTemplate,
  LlmInvoker,
  OptimizeMode,
  ParagraphSuggestion,
  ParsedParagraph,
  SelectionAiResponse,
  TitlePolishStyle,
  TitlePolishSuggestion,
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
  paragraphId?: unknown
  paragraphIndex?: unknown
  originalExcerpt?: unknown
  targetSpan?: unknown
  suggestedText?: unknown
  reason?: unknown
  findings?: unknown
  commentOnly?: unknown
  issueCategory?: unknown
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
          if (
            obj &&
            typeof obj === 'object' &&
            (typeof obj.paragraphIndex === 'number' || typeof obj.paragraphId === 'string')
          ) {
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
    typo: '任务：严格进行基础错别字与语法错误核查。只查找并修正：错别字、形近字/同音字误用、多字漏字、语病（主谓/动宾搭配不当、成分残缺、语序颠倒、否定失当、指代不明）及标点硬错。严禁进行文风润色、同义词替换或非必要改写；若无明确基础错误，suggestedText 必须与原文完全一致。',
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

function normalizeForAlignment(s: string): string {
  return s.replace(/[\s，。、；：！？（）()“”"‘’'【】[\]《》〈〉—–\-_·•.,;:!?/\\]+/g, '').toLowerCase()
}

function buildBigramMultiset(norm: string): Map<string, number> {
  const map = new Map<string, number>()
  for (let i = 0; i < norm.length - 1; i++) {
    const bg = norm.slice(i, i + 2)
    map.set(bg, (map.get(bg) ?? 0) + 1)
  }
  return map
}

function bigramDice(aNorm: string, bNorm: string): number {
  if (aNorm.length < 2 || bNorm.length < 2) {
    if (!aNorm || !bNorm) return 0
    return aNorm === bNorm ? 1 : 0
  }
  const aMap = buildBigramMultiset(aNorm)
  const bMap = buildBigramMultiset(bNorm)
  let shared = 0
  for (const [bg, cnt] of aMap) {
    const bCnt = bMap.get(bg)
    if (bCnt) shared += Math.min(cnt, bCnt)
  }
  return (2 * shared) / (aNorm.length - 1 + (bNorm.length - 1))
}

function bigramRecall(sourceNorm: string, probeNorm: string): number {
  if (probeNorm.length < 2) return probeNorm && sourceNorm.includes(probeNorm) ? 1 : 0
  if (sourceNorm.includes(probeNorm)) return 1
  const sMap = buildBigramMultiset(sourceNorm)
  const pMap = buildBigramMultiset(probeNorm)
  let shared = 0
  for (const [bg, cnt] of pMap) {
    const sCnt = sMap.get(bg)
    if (sCnt) shared += Math.min(cnt, sCnt)
  }
  return shared / (probeNorm.length - 1)
}

function extractQuotedSnippets(texts: readonly string[]): string[] {
  const out: string[] = []
  const re = /[“"「『《]([^”"」』》]{2,36})[”"」』》]/g
  for (const t of texts) {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(t)) !== null) {
      const norm = normalizeForAlignment(m[1] ?? '')
      if (norm.length >= 2) out.push(norm)
    }
  }
  return out
}

function computeParagraphAlignmentScore(paraText: string, item: RawSuggestionItem): number {
  const srcNorm = normalizeForAlignment(paraText)
  if (!srcNorm) return 0

  let bestSignal = 0

  // 1. Explicit originalExcerpt anchor from the model
  if (typeof item.originalExcerpt === 'string' && item.originalExcerpt.trim()) {
    const excNorm = normalizeForAlignment(item.originalExcerpt)
    if (excNorm.length >= 3) {
      bestSignal = Math.max(bestSignal, bigramRecall(srcNorm, excNorm))
    }
  }

  // 2. Suggested text similarity (usually 0.55..0.98 for the true paragraph, <0.12 for wrong paragraphs)
  if (typeof item.suggestedText === 'string' && item.suggestedText.trim()) {
    const sugNorm = normalizeForAlignment(item.suggestedText)
    if (sugNorm.length >= 4) {
      bestSignal = Math.max(bestSignal, bigramDice(srcNorm, sugNorm))
    }
  }

  // 3. Quoted phrases in reason/findings (crucial for commentOnly suggestions too)
  const notes: string[] = []
  if (typeof item.reason === 'string') notes.push(item.reason)
  if (Array.isArray(item.findings)) {
    for (const f of item.findings) {
      if (typeof f === 'string') notes.push(f)
    }
  }
  const quotes = extractQuotedSnippets(notes)
  if (quotes.length > 0) {
    let matched = 0
    for (const q of quotes) {
      if (srcNorm.includes(q)) matched++
    }
    const quoteRatio = matched / quotes.length
    if (matched > 0) {
      bestSignal = Math.max(bestSignal, 0.45 + 0.5 * quoteRatio)
    }
  }

  return bestSignal
}

function resolveItemParagraphInBatch(
  batch: readonly ParsedParagraph[],
  item: RawSuggestionItem,
): { para: ParsedParagraph; score: number } | null {
  if (batch.length === 0) return null

  const byPid = new Map<string, ParsedParagraph>()
  const byRealIndex = new Map<number, ParsedParagraph>()
  batch.forEach((p, idx) => {
    byPid.set(`P${idx + 1}`, p)
    byRealIndex.set(p.index, p)
  })

  // Step 1: Resolve initial candidate strictly inside this batch
  let initial: ParsedParagraph | undefined
  if (typeof item.paragraphId === 'string') {
    const cleaned = item.paragraphId.trim().replace(/^[\[\s]+|[\]\s]+$/g, '').toUpperCase()
    const pMatch = /^P(\d+)$/.exec(cleaned)
    if (pMatch) {
      initial = byPid.get(`P${Number(pMatch[1])}`)
    } else {
      const nMatch = /^#?(\d+)$/.exec(cleaned)
      if (nMatch) {
        const n = Number(nMatch[1])
        initial = byRealIndex.get(n) ?? (n >= 1 && n <= batch.length ? batch[n - 1] : undefined)
      }
    }
  }
  if (!initial && typeof item.paragraphIndex === 'number' && Number.isInteger(item.paragraphIndex)) {
    initial =
      byRealIndex.get(item.paragraphIndex) ??
      (item.paragraphIndex >= 0 && item.paragraphIndex < batch.length ? batch[item.paragraphIndex] : undefined)
  }

  // Single-paragraph batch: trust matched candidate without false rejection on heavy rewrites
  if (batch.length === 1) {
    const only = batch[0]!
    const score = computeParagraphAlignmentScore(only.text, item)
    if (initial || score >= 0.35) {
      return { para: only, score }
    }
    return null
  }

  // Step 2: Score every paragraph in this batch for text-alignment verification & auto-realignment
  let bestPara = batch[0]!
  let bestScore = -1
  for (const p of batch) {
    const s = computeParagraphAlignmentScore(p.text, item)
    if (s > bestScore) {
      bestScore = s
      bestPara = p
    }
  }

  if (initial) {
    const initialScore = computeParagraphAlignmentScore(initial.text, item)
    // Auto-realign when another paragraph in the same batch clearly matches much better
    if (bestPara.index !== initial.index && bestScore >= 0.35 && bestScore >= initialScore + 0.22) {
      return { para: bestPara, score: bestScore }
    }
    // Reject obvious cross-batch contamination / hallucination where suggestedText matches nothing in batch
    const sugLen = typeof item.suggestedText === 'string' ? normalizeForAlignment(item.suggestedText).length : 0
    if (sugLen >= 20 && initialScore < 0.12 && bestScore < 0.25) {
      return null
    }
    return { para: initial, score: initialScore }
  }

  // No valid ID at all, recover only if text match is unambiguously strong
  if (bestScore >= 0.45) {
    return { para: bestPara, score: bestScore }
  }
  return null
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
    typo: '严格基础纠错（仅查错别字、形近/同音字、多字漏字、病句语法错误、标点硬错）：绝对禁止润色文风或改写无错误的正常句子！仅返回确实存在基础硬伤的段落，并按最小范围给出修正，且在每条中标注 issueCategory（取值限定为 "typo" | "grammar" | "punctuation" | "duplication"）。',
    custom: `按用户要求优化：${params.customInstruction?.trim() || '全面优化'}`,
  }

  const system = [
    '你是资深中文党政公文与文档审校专家。',
    `模板规范：${styleGuideForTemplate(params.template)}`,
    `优化模式：${modeDesc[params.mode]}`,
    '仅返回有实质改进或风险提示的段落（表现良好的段落请跳过）。',
    '【严格对齐要求】每一段都以 [P1]、[P2]... 标号开头：paragraphId 必须严格照抄该段方括号内的标号（如 "P2"），严禁自行顺延编号或跨段张冠李戴；originalExcerpt 必须原样抄录该段原文开头约 10 个字用于校验。',
    '必须只返回一个合法 JSON 对象，不要输出 Markdown 代码块或其他说明；字符串内引号统一使用中文全角“”，不要使用未转义的英文双引号或真实换行：',
    params.mode === 'typo'
      ? '{"suggestions": [{"paragraphId": "P1", "originalExcerpt": "原文开头约10字", "issueCategory": "typo", "suggestedText": "仅修正错别字或病句后的整段文本", "reason": "指出具体错字/病句位置及修正依据", "findings": ["错别字：原词 → 正确词"], "commentOnly": false}]}'
      : '{"suggestions": [{"paragraphId": "P1", "originalExcerpt": "原文开头约10字", "suggestedText": "修改后的整段文本（若仅提核实批注则与原文保持一致）", "reason": "简明修改或核实说明", "findings": ["要点1"], "commentOnly": false}]}',
  ].join('\n')

  const batches = splitParagraphBatches(targets, 15, 3500)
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
        ? `（文档第 ${idx + 1}/${batches.length} 批；紧接上文参考，勿对上文生成建议：${prevContext.text.slice(0, 60)}）\n`
        : `（文档第 ${idx + 1}/${batches.length} 批）\n`
      const user = header + batch.map((p, localIdx) => `[P${localIdx + 1}][${p.role}] ${p.text}`).join('\n')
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
  const bestByParaIndex = new Map<number, { suggestion: ParagraphSuggestion; score: number }>()
  let seq = 1

  for (let bIdx = 0; bIdx < batches.length; bIdx++) {
    const batch = batches[bIdx]!
    const rawItems = batchOutputs[bIdx] ?? []
    for (const item of rawItems) {
      const resolved = resolveItemParagraphInBatch(batch, item)
      if (!resolved) continue
      const { para, score } = resolved
      const suggestedText = typeof item.suggestedText === 'string' && item.suggestedText.trim() !== ''
        ? item.suggestedText
        : para.text
      const commentOnly = item.commentOnly === true || suggestedText === para.text
      const reason = typeof item.reason === 'string' && item.reason.trim() !== '' ? item.reason.trim() : 'AI 优化建议'
      const findings = Array.isArray(item.findings)
        ? item.findings.filter((x): x is string => typeof x === 'string' && x.trim() !== '')
        : undefined
      const rawCat = typeof item.issueCategory === 'string' ? item.issueCategory.trim() : ''
      const issueCategory: BasicTextIssueKind | undefined =
        rawCat === 'typo' || rawCat === 'grammar' || rawCat === 'punctuation' || rawCat === 'duplication'
          ? rawCat
          : params.mode === 'typo'
            ? 'typo'
            : undefined

      const suggestion: ParagraphSuggestion = {
        id: `sug-${seq++}`,
        paragraphIndex: para.index,
        originalText: para.text,
        suggestedText: commentOnly ? para.text : suggestedText,
        mode: params.mode,
        issueCategory,
        reason,
        findings,
        commentOnly,
      }

      const prev = bestByParaIndex.get(para.index)
      if (!prev || score > prev.score) {
        bestByParaIndex.set(para.index, { suggestion, score })
      }
    }
  }

  for (const entry of [...bestByParaIndex.values()].sort((a, b) => a.suggestion.paragraphIndex - b.suggestion.paragraphIndex)) {
    suggestions.push(entry.suggestion)
  }

  return {
    suggestions,
    provider: lastProvider,
    model: lastModel,
    analyzedParagraphs: targets.length,
    batchCount: batches.length,
  }
}

export interface TitlePolishEngineParams {
  items: readonly ExtractedTitleItem[]
  template: FormatTemplate
  style?: TitlePolishStyle
  customInstruction?: string
  signal?: AbortSignal
}

export interface TitlePolishEngineResult {
  suggestions: TitlePolishSuggestion[]
  provider: string
  model: string
  analyzedCount: number
}

interface RawTitlePolishItem {
  itemId?: unknown
  suggestedHeading?: unknown
  reason?: unknown
  dimensions?: unknown
}

/**
 * Holistically polish a hierarchy of numbered titles & lead-in subheadings in a single coordinated pass
 * to maximize abstraction (概括性), leadership/framing (纲领性), conciseness (简洁性), and sibling uniformity (统一性).
 */
export async function runTitlePolishWithInvoker(
  invokeLlm: LlmInvoker,
  params: TitlePolishEngineParams,
): Promise<TitlePolishEngineResult> {
  if (params.items.length === 0) {
    throw new Error('未在选区或文档中识别到带序号的标题或段落小标题')
  }

  const style: TitlePolishStyle = params.style ?? 'govdoc-verb'
  const styleInstruction: Record<TitlePolishStyle, string> = {
    'govdoc-verb': '风格要求：党政公文精炼动宾式（强动词领起，如“强化/深化/统筹/压实/构建…”，庄重有力，同级结构一致）。',
    'parallel-concise': '风格要求：对仗工整排比式（同一层级下的兄弟标题保持字数相等或相近、词性结构严格对称，增强节奏感与视觉美感）。',
    'ultra-brief': '风格要求：极简核心词式（极致压减字数至 4–10 字核心主题词，一眼抓取全节重点）。',
    custom: `风格要求（用户自定义）：${params.customInstruction?.trim() || '全面提升概括性、纲领性、简洁性与统一性'}`,
  }

  const system = [
    '你是资深党政公文与材料总纂专家，专精多级标题与段首小标题统筹润色。',
    `当前模板：${styleGuideForTemplate(params.template)}`,
    styleInstruction[style],
    '核心润色原则（四维统筹）：',
    '1. 概括性：紧密结合该标题下属内容摘要，准确提炼本节/本段核心主旨，杜绝空泛或偏题；',
    '2. 纲领性：提升统领全节的站位与导向感，提纲挈领；',
    '3. 简洁性：删去冗余修饰与口语化表述，凝练有力；',
    '4. 统一性：同一层级（同属 L1/L2/L3/L4/L5）下的兄弟标题，必须在词性结构、句式风格、字数规模上高度统一。',
    '【硬性格式约束】：',
    '- 必须严格保留原条目编号前缀（如“一、”“（一）”“1.”“（1）”“一是”）；',
    '- 若标记为 [段首小标题]，必须保留原末尾句号或冒号（如“。”“：”），只润色小标题本身，严禁把后面的正文也写进 suggestedHeading；',
    '- 仅返回有实质优化空间的条目（原本已经极其精炼统一的可跳过）；',
    '- 必须只返回一个合法 JSON 对象，字符串内统一使用中文全角“”，不要输出 Markdown 围栏或多余说明：',
    '{"suggestions": [{"itemId": "T1", "suggestedHeading": "润色后的完整标题（含原编号前缀）", "reason": "简明说明从概括性/纲领性/简洁性/统一性做的提升", "dimensions": ["概括性", "统一性"]}]}',
  ].join('\n')

  const userLines = params.items.map(item => {
    const kindTag = item.isInlineLeadIn ? '段首小标题' : '独立标题'
    const ctx = item.contextSummary ? `\n  ↳ 下属内容参考：${item.contextSummary}` : ''
    return `[${item.id}][L${item.level}-${item.levelLabel}][${kindTag}][前缀:${item.numberingPrefix}] ${item.headingSpan}${ctx}`
  })

  const res = await invokeLlm({
    system,
    user: `请对以下 ${params.items.length} 条按层级排列的标题/小标题进行统筹润色：\n\n${userLines.join('\n')}`,
    maxTokens: 4096,
    signal: params.signal,
  })

  let rawItems: RawTitlePolishItem[] = []
  try {
    const parsed = extractJsonObject<{ suggestions?: RawTitlePolishItem[] }>(res.text)
    if (Array.isArray(parsed.suggestions)) rawItems = parsed.suggestions
  } catch {
    // Tolerant recovery for truncated JSON arrays
    const sanitized = sanitizeJsonText(res.text)
    const arrStart = sanitized.indexOf('[')
    if (arrStart >= 0) {
      let depth = 0
      let inStr = false
      let esc = false
      let start = -1
      for (let i = arrStart + 1; i < sanitized.length; i++) {
        const ch = sanitized[i]!
        if (inStr) {
          if (esc) esc = false
          else if (ch === '\\') esc = true
          else if (ch === '"') inStr = false
          continue
        }
        if (ch === '"') inStr = true
        else if (ch === '{') {
          if (depth === 0) start = i
          depth++
        } else if (ch === '}') {
          depth--
          if (depth === 0 && start >= 0) {
            try {
              const obj = JSON.parse(sanitized.slice(start, i + 1).replace(/,\s*([}\]])/g, '$1')) as RawTitlePolishItem
              if (obj && typeof obj.itemId === 'string') rawItems.push(obj)
            } catch {
              // ignore broken tail item
            }
            start = -1
          }
        }
      }
    }
  }

  const byId = new Map(params.items.map(it => [it.id.toUpperCase(), it]))
  const seen = new Set<string>()
  const suggestions: TitlePolishSuggestion[] = []
  let seq = 1

  for (const raw of rawItems) {
    if (typeof raw.itemId !== 'string') continue
    const key = raw.itemId.trim().replace(/^[\[\s]+|[\]\s]+$/g, '').toUpperCase()
    const item = byId.get(key)
    if (!item || seen.has(item.id)) continue

    let suggestedHeading = typeof raw.suggestedHeading === 'string' ? raw.suggestedHeading.trim() : ''
    if (!suggestedHeading) continue

    // Safeguard: ensure original numbering prefix is preserved if model omitted it
    const prefixTrimmed = item.numberingPrefix.trim()
    if (prefixTrimmed && !suggestedHeading.startsWith(prefixTrimmed) && !suggestedHeading.startsWith(item.numberingPrefix)) {
      suggestedHeading = item.numberingPrefix + suggestedHeading
    }

    // Safeguard: preserve trailing lead-in delimiter ("。" / "：") for inline lead-in subheadings
    if (item.isInlineLeadIn) {
      const origTail = /[。：:；]$/.exec(item.headingSpan)?.[0]
      if (origTail && !/[。：:；]$/.test(suggestedHeading)) {
        suggestedHeading += origTail
      }
    }

    if (suggestedHeading === item.headingSpan) continue
    seen.add(item.id)

    const reason = typeof raw.reason === 'string' && raw.reason.trim()
      ? raw.reason.trim()
      : '优化标题概括性、简洁性与同级统一性'
    const dimensions = Array.isArray(raw.dimensions)
      ? raw.dimensions.filter((x): x is string => typeof x === 'string' && x.trim() !== '')
      : undefined

    suggestions.push({
      id: `tp-${seq++}`,
      itemId: item.id,
      paragraphIndex: item.paragraphIndex,
      level: item.level,
      levelLabel: item.levelLabel,
      numberingPrefix: item.numberingPrefix,
      isInlineLeadIn: item.isInlineLeadIn,
      targetSpan: item.headingSpan,
      originalHeading: item.headingSpan,
      suggestedHeading,
      reason,
      dimensions,
    })
  }

  return {
    suggestions,
    provider: res.provider ?? '',
    model: res.model ?? '',
    analyzedCount: params.items.length,
  }
}
