import type {
  ExtractedTitleItem,
  HeadingHierarchyLevel,
  ParsedParagraph,
} from '../types.ts'

interface PrefixRule {
  level: HeadingHierarchyLevel
  levelLabel: string
  regex: RegExp
}

const LEVEL_RULES: readonly PrefixRule[] = [
  {
    level: 1,
    levelLabel: '一级标题',
    regex: /^(第[一二三四五六七八九十百千]+[章节部分]\s*|[一二三四五六七八九十百千]+、\s*)/,
  },
  {
    level: 2,
    levelLabel: '二级标题',
    regex: /^([（(][一二三四五六七八九十百千]+[）)]\s*)/,
  },
  {
    level: 3,
    levelLabel: '三级标题',
    regex: /^(\d+[.、．]\s*)(?!\d)/,
  },
  {
    level: 4,
    levelLabel: '四级标题',
    regex: /^([（(]\d+[）)]\s*|[①②③④⑤⑥⑦⑧⑨⑩]\s*)/,
  },
  {
    level: 5,
    levelLabel: '条目小标题',
    regex: /^([一二三四五六七八九十]是[，,：:]?\s*|第[一二三四五六七八九十]+[，,、：:]\s*|首先[，,：:]\s*|其次[，,：:]\s*|再次[，,：:]\s*|最后[，,：:]\s*)/,
  },
]

const INLINE_CLAUSE_MARKER_RE = /(?:^|[。！？；\n])\s*([一二三四五六七八九十]是[，,：:]?|第[一二三四五六七八九十]+[，,、：:]|[①②③④⑤⑥⑦⑧⑨⑩])/g

function findLeadInBoundary(text: string, prefixLen: number): number {
  const minPos = prefixLen + 2
  const maxPos = Math.min(text.length - 1, prefixLen + 48)
  for (let i = minPos; i <= maxPos; i++) {
    const ch = text[i]
    if (ch === '。' || ch === '：' || ch === ':' || ch === '；') {
      return i
    }
  }
  return -1
}

function stripTrailingDelimiter(s: string): string {
  return s.replace(/[。：:；;，,]+$/, '').trim()
}

function buildSectionSummary(
  paragraphs: readonly ParsedParagraph[],
  currentPos: number,
  currentLevel: HeadingHierarchyLevel,
): string {
  const snippets: string[] = []
  let totalLen = 0
  for (let j = currentPos + 1; j < paragraphs.length && snippets.length < 3 && totalLen < 220; j++) {
    const next = paragraphs[j]!
    const t = (next.text ?? '').trim()
    if (!t) continue
    // Stop when reaching another heading at the same or higher level
    const matched = LEVEL_RULES.find(r => r.regex.test(t))
    if (matched && matched.level <= currentLevel) break
    const take = t.slice(0, Math.min(110, 220 - totalLen))
    snippets.push(take)
    totalLen += take.length
  }
  return snippets.join(' / ')
}

/**
 * Extract hierarchical numbered headings, inline lead-in subheadings (e.g. "1. 强化保障。具体来看..."),
 * and numbered clause openers (e.g. "一是...二是...") from a selected or full list of paragraphs.
 */
export function extractNumberedTitles(
  paragraphs: readonly ParsedParagraph[],
): ExtractedTitleItem[] {
  const items: ExtractedTitleItem[] = []
  let seq = 1

  for (let idx = 0; idx < paragraphs.length; idx++) {
    const para = paragraphs[idx]!
    const rawText = para.text ?? ''
    const trimmed = rawText.trim()
    if (!trimmed || trimmed.length < 3) continue
    if (para.role === 'date' || para.role === 'signature' || para.role === 'blank') continue

    // 1. Check paragraph-leading numbered heading / lead-in subheading
    let matchedRule: PrefixRule | undefined
    let prefix = ''
    for (const rule of LEVEL_RULES) {
      const m = rule.regex.exec(trimmed)
      if (m) {
        matchedRule = rule
        prefix = m[1]!
        break
      }
    }

    if (matchedRule) {
      const rest = trimmed.slice(prefix.length)
      if (rest.trim().length < 2) continue

      const leadBoundary = findLeadInBoundary(trimmed, prefix.length)
      const isStandaloneShort = trimmed.length <= 46 && (leadBoundary < 0 || leadBoundary === trimmed.length - 1)

      if (isStandaloneShort) {
        items.push({
          id: `T${seq++}`,
          paragraphIndex: para.index,
          level: matchedRule.level,
          levelLabel: matchedRule.levelLabel,
          numberingPrefix: prefix,
          headingSpan: trimmed,
          titleBody: stripTrailingDelimiter(rest),
          isInlineLeadIn: false,
          fullParagraphText: rawText,
          contextSummary: buildSectionSummary(paragraphs, idx, matchedRule.level),
        })
        continue
      }

      if (leadBoundary > prefix.length) {
        const headingSpan = trimmed.slice(0, leadBoundary + 1)
        const afterLead = trimmed.slice(leadBoundary + 1).trim()
        items.push({
          id: `T${seq++}`,
          paragraphIndex: para.index,
          level: matchedRule.level,
          levelLabel: matchedRule.levelLabel,
          numberingPrefix: prefix,
          headingSpan,
          titleBody: stripTrailingDelimiter(headingSpan.slice(prefix.length)),
          isInlineLeadIn: afterLead.length > 0,
          fullParagraphText: rawText,
          contextSummary: afterLead.slice(0, 200) || buildSectionSummary(paragraphs, idx, matchedRule.level),
        })
      } else if (trimmed.length <= 72) {
        items.push({
          id: `T${seq++}`,
          paragraphIndex: para.index,
          level: matchedRule.level,
          levelLabel: matchedRule.levelLabel,
          numberingPrefix: prefix,
          headingSpan: trimmed,
          titleBody: stripTrailingDelimiter(rest),
          isInlineLeadIn: false,
          fullParagraphText: rawText,
          contextSummary: buildSectionSummary(paragraphs, idx, matchedRule.level),
        })
      }

      // Also scan for additional mid-paragraph numbered sentences (e.g. "一是...。二是...。三是...")
      if (matchedRule.level === 5 && leadBoundary > prefix.length) {
        const tailStart = leadBoundary + 1
        INLINE_CLAUSE_MARKER_RE.lastIndex = 0
        const tailText = trimmed.slice(tailStart)
        let cm: RegExpExecArray | null
        while ((cm = INLINE_CLAUSE_MARKER_RE.exec(tailText)) !== null) {
          const marker = cm[1]!
          const markerOffset = tailText.indexOf(marker, cm.index)
          if (markerOffset < 0) continue
          const absStart = tailStart + markerOffset
          const bnd = findLeadInBoundary(trimmed, absStart + marker.length)
          if (bnd > absStart + marker.length) {
            const span = trimmed.slice(absStart, bnd + 1)
            const body = stripTrailingDelimiter(span.slice(marker.length))
            if (body.length >= 2) {
              items.push({
                id: `T${seq++}`,
                paragraphIndex: para.index,
                level: 5,
                levelLabel: '条目小标题',
                numberingPrefix: marker,
                headingSpan: span,
                titleBody: body,
                isInlineLeadIn: true,
                fullParagraphText: rawText,
                contextSummary: trimmed.slice(bnd + 1, bnd + 160).trim(),
              })
            }
          }
        }
      }
      continue
    }

    // 2. Check mid-paragraph multi-item enumerations (e.g. "具体包括：一是……；二是……")
    INLINE_CLAUSE_MARKER_RE.lastIndex = 0
    const foundInline: Array<{ marker: string; start: number }> = []
    let m: RegExpExecArray | null
    while ((m = INLINE_CLAUSE_MARKER_RE.exec(trimmed)) !== null) {
      const marker = m[1]!
      const pos = trimmed.indexOf(marker, m.index)
      if (pos >= 0) foundInline.push({ marker, start: pos })
    }
    if (foundInline.length >= 2) {
      for (const hit of foundInline) {
        const bnd = findLeadInBoundary(trimmed, hit.start + hit.marker.length)
        if (bnd > hit.start + hit.marker.length) {
          const span = trimmed.slice(hit.start, bnd + 1)
          const body = stripTrailingDelimiter(span.slice(hit.marker.length))
          if (body.length >= 2) {
            items.push({
              id: `T${seq++}`,
              paragraphIndex: para.index,
              level: 5,
              levelLabel: '条目小标题',
              numberingPrefix: hit.marker,
              headingSpan: span,
              titleBody: body,
              isInlineLeadIn: true,
              fullParagraphText: rawText,
              contextSummary: trimmed.slice(bnd + 1, bnd + 160).trim(),
            })
          }
        }
      }
    }
  }

  return items
}
