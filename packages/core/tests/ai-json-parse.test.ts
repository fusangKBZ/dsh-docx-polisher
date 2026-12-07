import { describe, expect, it } from 'vitest'
import {
  extractJsonObject,
  extractSuggestionsTolerant,
  runSelectionAiWithInvoker,
  splitParagraphBatches,
  unescapeLiteralNewlines,
} from '../src/ai/engine.ts'
import { GBT9704_TEMPLATE } from '../src/ooxml/templates.ts'
import type { ParsedParagraph } from '../src/types.ts'

describe('Tolerant LLM JSON parsing', () => {
  it('parses fenced JSON with trailing commas and raw newlines inside strings', () => {
    const raw = '```json\n{\n  "suggestedText": "第一行\n第二行",\n  "reason": "规范表达",\n}\n```'
    const obj = extractJsonObject<{ suggestedText: string; reason: string }>(raw)
    expect(obj.suggestedText).toBe('第一行\n第二行')
    expect(obj.reason).toBe('规范表达')
  })

  it('recovers complete suggestion items even when output is truncated mid-array', () => {
    const truncated = `{
      "suggestions": [
        { "paragraphIndex": 1, "suggestedText": "优化后的段落一", "reason": "精简措辞", "commentOnly": false },
        { "paragraphIndex": 4, "suggestedText": "优化后的段落四", "reason": "规范用语", "findings": ["去口语化"] },
        { "paragraphIndex": 7, "suggestedText": "这段写到一半被 maxTokens 截断了`
    const items = extractSuggestionsTolerant(truncated)
    expect(items).toHaveLength(2)
    expect(items[0]!.paragraphIndex).toBe(1)
    expect(items[1]!.paragraphIndex).toBe(4)
  })

  it('splits 120-paragraph long documents into balanced batches covering every trailing paragraph', () => {
    const paras: ParsedParagraph[] = Array.from({ length: 120 }, (_, i) => ({
      index: i,
      text: `第 ${i + 1} 段企业简介正文内容，用于测试长文档全篇分批分析不截断。`,
      originalText: '',
      revisedText: '',
      segments: [],
      role: 'body',
    }))
    const batches = splitParagraphBatches(paras, 15, 3500)
    expect(batches.length).toBe(8)
    const flattened = batches.flat()
    expect(flattened).toHaveLength(120)
    expect(flattened[0]!.index).toBe(0)
    expect(flattened[119]!.index).toBe(119)
  })

  it('unescapes double-escaped literal \\n/\\r\\n/\\t from LLM JSON while preserving Windows paths', async () => {
    expect(unescapeLiteralNewlines('第一段内容。\\n第二段内容。\\n\\n第三段内容。')).toBe(
      '第一段内容。\n第二段内容。\n\n第三段内容。',
    )
    expect(unescapeLiteralNewlines('行一\\r\\n行二')).toBe('行一\n行二')
    expect(unescapeLiteralNewlines('路径位于 C:\\new_folder\\readme.txt 中。\\n下一段。')).toBe(
      '路径位于 C:\\new_folder\\readme.txt 中。\n下一段。',
    )
    // Preserves literal \n if the original text intentionally contained it
    expect(unescapeLiteralNewlines('示例：使用 \\n 换行', '示例：使用 \\n 换行')).toBe('示例：使用 \\n 换行')

    // End-to-end: LLM returns double-escaped \\n inside JSON string
    const paragraphs: ParsedParagraph[] = [
      {
        index: 0,
        text: '加快推进数据共享工作。',
        originalText: '加快推进数据共享工作。',
        revisedText: '加快推进数据共享工作。',
        segments: [{ kind: 'normal', text: '加快推进数据共享工作。' }],
        role: 'body',
      },
    ]
    const res = await runSelectionAiWithInvoker(
      async () => ({
        text: '{"suggestedText":"总起要求。\\\\n一是完善数据目录。\\\\n二是健全协同机制。","reason":"分层展开\\\\n增强条理","findings":["补充举措\\\\n明晰路径"]}',
      }),
      {
        paragraphs,
        template: GBT9704_TEMPLATE,
        mode: 'expand',
        selectedText: '加快推进数据共享工作。',
        paragraphIndex: 0,
      },
    )
    expect(res.suggestedText).toBe('总起要求。\n一是完善数据目录。\n二是健全协同机制。')
    expect(res.suggestedText).not.toContain('\\n')
    expect(res.reason).toBe('分层展开\n增强条理')
    expect(res.findings[0]).toBe('补充举措\n明晰路径')
  })
})
