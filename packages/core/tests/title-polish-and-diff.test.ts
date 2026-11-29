import { describe, expect, it } from 'vitest'
import {
  computeMinimalDiffHunks,
  extractNumberedTitles,
  GBT9704_TEMPLATE,
  runTitlePolishWithInvoker,
  type ParsedParagraph,
} from '../src/index.ts'

function mkPara(index: number, text: string, role: ParsedParagraph['role'] = 'body'): ParsedParagraph {
  return {
    index,
    text,
    originalText: text,
    revisedText: text,
    segments: [{ kind: 'normal', text }],
    role,
  }
}

describe('minimal diff hunks & hierarchical title polish', () => {
  it('computes minimal non-overlapping diff hunks instead of whole-paragraph rewrites', () => {
    const oldText = '一、强化资金保障。我市高度重视高水平研究机构培育，提供了有力的科技支撑，余下6家实施一院一策管理。'
    const newText = '一、强化资金保障。我市高度重视高水平研究机构培育，提供了有力科技支撑，其余6家实施“一院一策”管理。'
    const hunks = computeMinimalDiffHunks(oldText, newText)

    expect(hunks.length).toBeGreaterThanOrEqual(3)
    // Untouched bold prefix "一、强化资金保障。" is completely outside all hunks
    expect(hunks[0]!.oldStart).toBeGreaterThan(20)
    // Applying hunks right-to-left reconstructs exact newText
    let reconstructed = oldText
    for (let i = hunks.length - 1; i >= 0; i--) {
      const h = hunks[i]!
      expect(reconstructed.slice(h.oldStart, h.oldEnd)).toBe(h.oldText)
      reconstructed = reconstructed.slice(0, h.oldStart) + h.newText + reconstructed.slice(h.oldEnd)
    }
    expect(reconstructed).toBe(newText)
  })

  it('extracts multi-level headings, inline lead-in subheadings, and numbered clauses', () => {
    const paras = [
      mkPara(0, '一、总体工作进展情况介绍', 'heading1'),
      mkPara(1, '（一）关于创新平台建设方面的主要做法', 'heading2'),
      mkPara(2, '1. 加快完善制度体系建设，把资金管好用好。具体来看，2026年共投入专项经费3000万元用于平台运营。'),
      mkPara(3, '2. 持续加强人才队伍建设。通过校地合作引进高层次专家20名。'),
      mkPara(4, '一是强化统筹协调。各部门形成合力；二是压实主体责任。明确考核指标。'),
    ]

    const items = extractNumberedTitles(paras)
    expect(items.length).toBe(6)
    expect(items[0]).toMatchObject({ level: 1, numberingPrefix: '一、', isInlineLeadIn: false })
    expect(items[1]).toMatchObject({ level: 2, numberingPrefix: '（一）', isInlineLeadIn: false })
    expect(items[2]).toMatchObject({
      level: 3,
      numberingPrefix: '1. ',
      headingSpan: '1. 加快完善制度体系建设，把资金管好用好。',
      isInlineLeadIn: true,
    })
    expect(items[2]!.contextSummary).toContain('3000万元')
    expect(items[4]).toMatchObject({ level: 5, numberingPrefix: '一是', isInlineLeadIn: true })
    expect(items[5]).toMatchObject({ level: 5, numberingPrefix: '二是', isInlineLeadIn: true })
  })

  it('polishes extracted title hierarchy holistically while preserving numbering prefixes and delimiters', async () => {
    const paras = [
      mkPara(0, '一、关于创新平台下一步的工作打算和想法', 'heading1'),
      mkPara(1, '1. 把资金管理制度进一步完善好。下一步建立专项台账，实行绩效挂钩拨付。'),
      mkPara(2, '2. 加强对入驻团队的考核评价工作。每年开展第三方审计与评估。'),
    ]
    const items = extractNumberedTitles(paras)

    const res = await runTitlePolishWithInvoker(
      async () => ({
        provider: 'mock',
        model: 'mock-llm',
        text: JSON.stringify({
          suggestions: [
            {
              itemId: 'T1',
              suggestedHeading: '创新平台下一步工作设想', // intentionally omits prefix to test safeguard
              reason: '压减冗余修饰，增强纲领性',
              dimensions: ['概括性', '简洁性'],
            },
            {
              itemId: 'T2',
              suggestedHeading: '1. 健全资金绩效管理机制', // intentionally omits trailing period to test safeguard
              reason: '与同级标题保持动宾结构统一',
              dimensions: ['纲领性', '统一性'],
            },
            {
              itemId: 'T3',
              suggestedHeading: '2. 强化入驻团队考核评估。',
              reason: '精简虚词，与第1条字数结构工整对齐',
              dimensions: ['简洁性', '统一性'],
            },
          ],
        }),
      }),
      { items, template: GBT9704_TEMPLATE, style: 'govdoc-verb' },
    )

    expect(res.suggestions).toHaveLength(3)
    expect(res.suggestions[0]!.suggestedHeading).toBe('一、创新平台下一步工作设想')
    expect(res.suggestions[1]!.suggestedHeading).toBe('1. 健全资金绩效管理机制。')
    expect(res.suggestions[1]!.targetSpan).toBe('1. 把资金管理制度进一步完善好。')
    expect(res.suggestions[2]!.suggestedHeading).toBe('2. 强化入驻团队考核评估。')
  })
})
