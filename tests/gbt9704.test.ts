import { describe, expect, it } from 'vitest'
import { createDefectiveGovdocBuffer } from './fixtures.ts'
import { extractTemplateFromDocx, inspectDocxBuffer } from '../src/ooxml/gbt9704-rules.ts'
import { applyDocxFixesAndEdits, convertChineseDateToArabic } from '../src/ooxml/gbt9704-fixer.ts'
import { ACADEMIC_TEMPLATE, GBT9704_TEMPLATE } from '../src/ooxml/templates.ts'

describe('GB/T 9704 rules & multi-template engine', () => {
  it('converts Chinese official dates to Arabic numerals', () => {
    expect(convertChineseDateToArabic('二〇二六年十一月二十九日')).toBe('2026年11月29日')
    expect(convertChineseDateToArabic('二〇〇八年十月十日')).toBe('2008年10月10日')
    expect(convertChineseDateToArabic('2026年11月29日')).toBe('2026年11月29日')
  })

  it('diagnoses defective govdoc accurately against GB/T 9704', async () => {
    const buf = await createDefectiveGovdocBuffer()
    const report = await inspectDocxBuffer(buf, 'notice.docx', GBT9704_TEMPLATE)

    expect(report.score).toBeLessThan(60)
    const codes = new Set(report.diagnostics.map(d => d.ruleCode))
    expect(codes.has('PAGE_MARGINS')).toBe(true)
    expect(codes.has('PAGE_NUMBER_MISSING')).toBe(true)
    expect(codes.has('TITLE_FONT')).toBe(true)
    expect(codes.has('TITLE_TRAILING_PUNCT')).toBe(true)
    expect(codes.has('SALUTATION_COLON')).toBe(true)
    expect(codes.has('HEADING_L2_BRACKET')).toBe(true)
    expect(codes.has('HEADING_L3_DOT')).toBe(true)
    expect(codes.has('MANUAL_INDENT_SPACES')).toBe(true)
    expect(codes.has('DATE_ARABIC_REQUIRED')).toBe(true)
  })

  it('fixes GB/T 9704 defects and raises compliance score dramatically', async () => {
    const buf = await createDefectiveGovdocBuffer()
    const result = await applyDocxFixesAndEdits(buf, {
      template: GBT9704_TEMPLATE,
      applyFormatFixes: true,
      outputMode: 'clean',
      addFormatComments: false,
      outputFilePathForReport: 'notice_optimized.docx',
    })

    expect(result.formatFixesApplied).toBeGreaterThan(5)
    expect(result.inspectAfter.score).toBeGreaterThanOrEqual(95)
    expect(result.inspectAfter.page.marginTopMm).toBeCloseTo(37, 0)
    expect(result.inspectAfter.page.marginBottomMm).toBeCloseTo(35, 0)
    expect(result.inspectAfter.page.marginLeftMm).toBeCloseTo(28, 0)
    expect(result.inspectAfter.page.marginRightMm).toBeCloseTo(26, 0)
    expect(result.inspectAfter.page.hasFooterPageNumber).toBe(true)

    const texts = result.inspectAfter.paragraphs.map(p => p.text)
    expect(texts[0]).toBe('关于进一步推进数字化政务服务提质增效的通知')
    expect(texts[1]).toBe('各有关单位：')
    expect(texts.some(t => t.startsWith('（一）'))).toBe(true)
    expect(texts.some(t => t.startsWith('1.'))).toBe(true)
    expect(texts.some(t => t === '2026年11月29日')).toBe(true)
  })

  it('supports switching to Academic Thesis template & extracting custom template from docx', async () => {
    const buf = await createDefectiveGovdocBuffer()
    const fixed = await applyDocxFixesAndEdits(buf, {
      template: ACADEMIC_TEMPLATE,
      applyFormatFixes: true,
      outputMode: 'clean',
      addFormatComments: false,
      outputFilePathForReport: 'paper_optimized.docx',
    })

    expect(fixed.inspectAfter.page.marginTopMm).toBeCloseTo(25.4, 0)
    expect(fixed.inspectAfter.page.marginLeftMm).toBeCloseTo(31.7, 0)

    const extracted = await extractTemplateFromDocx(fixed.buffer, '我的高校模板')
    expect(extracted.builtin).toBe(false)
    expect(extracted.name).toBe('我的高校模板')
    expect(extracted.page.marginTopMm).toBeCloseTo(25.4, 0)
    expect(extracted.body.zhFont).toBe('宋体')
    expect(extracted.body.fontSizePt).toBe(12)
  })
})
