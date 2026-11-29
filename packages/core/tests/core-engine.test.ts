import { describe, expect, it } from 'vitest'
import {
  createOpenAiLlmInvoker,
  GBT9704_TEMPLATE,
  inspectDocumentSnapshot,
  normalizeChatCompletionsUrl,
  normalizeParagraphTextForTemplate,
  runDocumentAiOptimizeWithInvoker,
  TemplateRegistry,
  type ParsedParagraph,
  type TemplateStoreData,
} from '../src/index.ts'

describe('@docx-polisher/core host-agnostic engines', () => {
  it('inspects an in-memory document snapshot identically to OOXML rules', () => {
    const paragraphs: ParsedParagraph[] = [
      {
        index: 0,
        text: '关于开展年度公文核查的通知。',
        originalText: '关于开展年度公文核查的通知。',
        revisedText: '关于开展年度公文核查的通知。',
        segments: [{ kind: 'normal', text: '关于开展年度公文核查的通知。' }],
        role: 'body',
        zhFont: '宋体',
        fontSizePt: 12,
        align: 'left',
      },
      {
        index: 1,
        text: '    各单位,请于二〇二六年十一月二十九日前报送材料.',
        originalText: '    各单位,请于二〇二六年十一月二十九日前报送材料.',
        revisedText: '    各单位,请于二〇二六年十一月二十九日前报送材料.',
        segments: [{ kind: 'normal', text: '    各单位,请于二〇二六年十一月二十九日前报送材料.' }],
        role: 'body',
        zhFont: '宋体',
        fontSizePt: 12,
        align: 'left',
      },
      {
        index: 2,
        text: '二〇二六年十一月二十九日',
        originalText: '二〇二六年十一月二十九日',
        revisedText: '二〇二六年十一月二十九日',
        segments: [{ kind: 'normal', text: '二〇二六年十一月二十九日' }],
        role: 'body',
      },
    ]

    const result = inspectDocumentSnapshot(
      {
        filePath: 'wps://active.docx',
        page: {
          widthMm: 210,
          heightMm: 297,
          marginTopMm: 25.4,
          marginBottomMm: 25.4,
          marginLeftMm: 31.8,
          marginRightMm: 31.8,
          hasFooterPageNumber: false,
        },
        paragraphs,
      },
      GBT9704_TEMPLATE,
    )

    expect(result.score).toBeLessThan(80)
    expect(result.paragraphs[0]!.role).toBe('title')
    expect(result.paragraphs[2]!.role).toBe('date')
    const codes = new Set(result.diagnostics.map(d => d.ruleCode))
    expect(codes.has('PAGE_MARGINS')).toBe(true)
    expect(codes.has('TITLE_TRAILING_PUNCT')).toBe(true)
    expect(codes.has('MANUAL_INDENT_SPACES')).toBe(true)
    expect(codes.has('HALF_WIDTH_PUNCTUATION')).toBe(true)
    expect(codes.has('DATE_ARABIC_REQUIRED')).toBe(true)
  })

  it('normalizes paragraph text consistently for both OOXML and WPS formatters', () => {
    expect(normalizeParagraphTextForTemplate('关于加强管理的通知。', 'title', GBT9704_TEMPLATE)).toBe('关于加强管理的通知')
    expect(normalizeParagraphTextForTemplate('一、强化制度建设。', 'heading1', GBT9704_TEMPLATE)).toBe('一、强化制度建设')
    expect(normalizeParagraphTextForTemplate('1、强化制度建设', 'heading3', GBT9704_TEMPLATE)).toBe('1.强化制度建设')
    expect(normalizeParagraphTextForTemplate('  各部门,请抓紧落实(务必准时)!', 'body', GBT9704_TEMPLATE)).toBe('各部门，请抓紧落实（务必准时）！')
    expect(normalizeParagraphTextForTemplate('二〇二六年十一月二十九日', 'date', GBT9704_TEMPLATE)).toBe('2026年11月29日')
  })

  it('invokes OpenAI-compatible HTTP endpoints and tracks batch progress', async () => {
    expect(normalizeChatCompletionsUrl('https://api.deepseek.com/v1/')).toBe('https://api.deepseek.com/v1/chat/completions')
    expect(normalizeChatCompletionsUrl('http://127.0.0.1:11434/v1/chat/completions')).toBe('http://127.0.0.1:11434/v1/chat/completions')

    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          model: 'deepseek-chat',
          choices: [
            {
              message: {
                content: JSON.stringify({
                  suggestions: [
                    {
                      paragraphIndex: 0,
                      suggestedText: '请各部门严格按照本通知要求落实。',
                      reason: '去除口语化表述',
                      commentOnly: false,
                    },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )

    const invoker = createOpenAiLlmInvoker(
      {
        providerName: 'deepseek',
        baseUrl: 'https://api.deepseek.com/v1',
        apiKey: 'test-key',
        model: 'deepseek-chat',
      },
      mockFetch,
    )

    const progressEvents: Array<[number, number]> = []
    const res = await runDocumentAiOptimizeWithInvoker(invoker, {
      paragraphs: [
        {
          index: 0,
          text: '请大家一定要按这个通知来办。',
          originalText: '请大家一定要按这个通知来办。',
          revisedText: '请大家一定要按这个通知来办。',
          segments: [{ kind: 'normal', text: '请大家一定要按这个通知来办。' }],
          role: 'body',
        },
      ],
      template: GBT9704_TEMPLATE,
      mode: 'polish',
      onProgress: (done, total) => progressEvents.push([done, total]),
    })

    expect(res.suggestions).toHaveLength(1)
    expect(res.suggestions[0]!.suggestedText).toBe('请各部门严格按照本通知要求落实。')
    expect(res.provider).toBe('deepseek')
    expect(progressEvents).toEqual([[0, 1], [1, 1]])
  })

  it('manages built-in and custom templates via storage adapter', async () => {
    let persisted: TemplateStoreData | null = null
    const reg = new TemplateRegistry({
      load: async () => persisted,
      save: async (data) => {
        persisted = JSON.parse(JSON.stringify(data)) as TemplateStoreData
      },
    })

    const initial = await reg.list()
    expect(initial.activeTemplateId).toBe('gbt9704')
    expect(initial.templates.length).toBeGreaterThanOrEqual(3)

    const saved = await reg.save({
      ...GBT9704_TEMPLATE,
      id: 'custom-wps-test',
      name: '省厅内部模板',
      builtin: false,
      category: 'custom',
    })
    await reg.setActive(saved.id)
    const after = await reg.list()
    expect(after.activeTemplateId).toBe('custom-wps-test')
    expect(after.templates.some(t => t.id === 'custom-wps-test')).toBe(true)

    await reg.remove('custom-wps-test')
    const afterDel = await reg.list()
    expect(afterDel.activeTemplateId).toBe('gbt9704')
  })

  it('prevents blank-line hits and auto-realigns shifted LLM paragraph indices within a batch', async () => {
    const mk = (index: number, text: string, role: ParsedParagraph['role'] = 'body'): ParsedParagraph => ({
      index,
      text,
      originalText: text,
      revisedText: text,
      segments: [{ kind: 'normal', text }],
      role,
    })

    const paragraphs: ParsedParagraph[] = [
      mk(0, '关于部分创新平台的下一步工作设想', 'title'),
      mk(1, '近年来，我市高度重视高水平研究机构的培育建设，为全市产业高质量发展提供了有力的科技支撑。'),
      mk(2, '', 'blank'),
      mk(3, '目前，市科技局主管共建的研究院现存8家，其中两家实现自我造血、能自负盈亏，余下6家实施一院一策管理。'),
      mk(4, '一、研究院总体情况', 'heading1'),
      mk(5, '经市政府常务会议审议同意，2022年2月25日由市科技局与中国发明协会签订协议，并将莞韶城4号楼提供给中发院作为办公场地。'),
      mk(6, '2020年11月29日，市政府与武汉理工大学签署共建协议。对办公场地实行五年免租。'),
      mk(7, '经市政府常务会议审议同意，由市科技局与江苏集萃研究院签订协议，提供莞韶城内不少于2000平方米办公场地。'),
    ]

    let capturedUserPrompt = ''
    const res = await runDocumentAiOptimizeWithInvoker(
      async req => {
        capturedUserPrompt = req.user
        return {
          provider: 'mock',
          model: 'mock-llm',
          text: JSON.stringify({
            suggestions: [
              // 1. Clean P2 match -> real index 1
              {
                paragraphId: 'P2',
                originalExcerpt: '近年来，我市高度重视',
                suggestedText: '近年来，我市高度重视高水平研究机构的培育建设，为全市产业高质量发展提供了有力科技支撑。',
                reason: '删去“提供了有力的科技支撑”中多余的“的”字',
                commentOnly: false,
              },
              // 2. Legacy shifted index=2 (blank line!) whose content clearly belongs to real index 3
              {
                paragraphIndex: 2,
                suggestedText: '目前，市科技局主管共建的研究院现存8家，其中两家实现自我造血、自负盈亏，其余6家实施“一院一策”管理。',
                reason: '将“能自负盈亏”改为“自负盈亏”，“余下”改为“其余”',
                commentOnly: false,
              },
              // 3. Off-by-one wrong P5 pointing to 中发院, while text & reason clearly belong to index 7 (江苏集萃)
              {
                paragraphId: 'P5',
                suggestedText: '经市政府常务会议审议同意，由市科技局与江苏集萃研究院签订协议，提供莞韶城内不少于2000平方米的办公场地。',
                reason: '“提供莞韶城内不少于2000平方米办公场地”宜补“的”字',
                commentOnly: false,
              },
              // 4. commentOnly with wrong P4 (heading) whose quoted term "中发院" clearly belongs to index 5
              {
                paragraphId: 'P4',
                suggestedText: '',
                reason: '“中发院”为简称，首次出现宜使用全称',
                findings: ['简称“中发院”首次出现建议核实是否已在前文定义'],
                commentOnly: true,
              },
              // 5. Completely unrelated hallucinated paragraph -> must be rejected
              {
                paragraphId: 'P6',
                suggestedText: '这是一段完全来自其他无关文档的幻觉正文内容，与本批次任何段落都毫无关系且长度超过二十个字。',
                reason: '无关修改',
                commentOnly: false,
              },
            ],
          }),
        }
      },
      {
        paragraphs,
        template: GBT9704_TEMPLATE,
        mode: 'polish',
      },
    )

    // Prompt uses contiguous batch-local IDs P1..P7 (blank line excluded)
    expect(capturedUserPrompt).toContain('[P1][title]')
    expect(capturedUserPrompt).toContain('[P7][body]')
    expect(capturedUserPrompt).not.toContain('[#')

    // All 4 valid suggestions land on their EXACT true paragraph indices; hallucinated #5 is dropped
    const byIdx = new Map(res.suggestions.map(s => [s.paragraphIndex, s]))
    expect(res.suggestions).toHaveLength(4)
    expect(byIdx.has(2)).toBe(false) // blank line never matched
    expect(byIdx.has(6)).toBe(false) // hallucination dropped

    expect(byIdx.get(1)?.originalText).toContain('提供了有力的科技支撑')
    expect(byIdx.get(3)?.originalText).toContain('能自负盈亏')
    expect(byIdx.get(5)?.originalText).toContain('中发院')
    expect(byIdx.get(5)?.commentOnly).toBe(true)
    expect(byIdx.get(5)?.suggestedText).toBe(paragraphs[5]!.text)
    expect(byIdx.get(7)?.originalText).toContain('江苏集萃')
    expect(byIdx.get(7)?.suggestedText).toContain('不少于2000平方米的办公场地')
  })
})
