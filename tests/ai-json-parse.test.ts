import { describe, expect, it } from 'vitest'
import { extractJsonObject, extractSuggestionsTolerant, splitParagraphBatches } from '../src/host/ai-optimizer.ts'
import type { ParsedParagraph } from '../src/shared/types.ts'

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
})
