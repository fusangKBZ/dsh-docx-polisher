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
})
