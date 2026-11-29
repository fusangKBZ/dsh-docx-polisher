import { describe, expect, it } from 'vitest'
import {
  applyDocxFixesAndEdits,
  checkBasicTextIssues,
  GBT9704_TEMPLATE,
  inspectDocxBuffer,
  loadDocx,
  type ParsedParagraph,
} from '../src/index.ts'
import { createDefectiveGovdocBuffer } from './fixtures.ts'

function makePara(index: number, text: string): ParsedParagraph {
  return {
    index,
    text,
    originalText: text,
    revisedText: text,
    segments: [{ kind: 'normal', text }],
    role: 'body',
  }
}

describe('basic-text-checker & duplex page numbers', () => {
  it('detects typos, duplicated words, repeated punctuation, and unmatched quotes with zero API', () => {
    const paras = [
      makePara(0, '各部门要再接再励，切实贯彻落时各项布署，绝不松驰。'),
      makePara(1, '我们要的的大力推进工作，，确保（核心任务落实。'),
      makePara(2, '各单位要一如既往、实事求是地开展专项督查工作。'),
    ]
    const res = checkBasicTextIssues(paras)
    expect(res.checkedParagraphs).toBe(3)
    expect(res.counts.typo).toBeGreaterThanOrEqual(4)
    expect(res.counts.duplication).toBeGreaterThanOrEqual(1)
    expect(res.counts.punctuation).toBeGreaterThanOrEqual(2)
    expect(res.issues.some(i => i.targetSpan === '再接再励' && i.suggestedSpan === '再接再厉')).toBe(true)
    expect(res.issues.some(i => i.targetSpan === '贯彻落时' && i.suggestedSpan === '贯彻落实')).toBe(true)
    expect(res.issues.some(i => i.paragraphIndex === 1 && i.commentOnly)).toBe(true)
    expect(res.issues.some(i => i.paragraphIndex === 2)).toBe(false)
  })

  it('writes GB/T 9704 duplex (odd/even) Songti 14pt page numbers in OOXML without duplication', async () => {
    const buf = await createDefectiveGovdocBuffer()
    const fixed = await applyDocxFixesAndEdits(buf, {
      template: GBT9704_TEMPLATE,
      applyFormatFixes: true,
      outputMode: 'clean',
      outputFilePathForReport: 'fixed.docx',
    })

    const handle = await loadDocx(fixed.buffer)
    const settingsXml = await handle.zip.file('word/settings.xml')?.async('string')
    const oddFooterXml = await handle.zip.file('word/footer1.xml')?.async('string')
    const evenFooterXml = await handle.zip.file('word/footer2.xml')?.async('string')

    expect(settingsXml).toContain('evenAndOddHeaders')
    expect(oddFooterXml).toContain('w:val="right"')
    expect(oddFooterXml).toContain('w:rightChars="100"')
    expect(oddFooterXml).toContain('宋体')
    expect(oddFooterXml).toContain('w:val="28"')
    expect(evenFooterXml).toContain('w:val="left"')
    expect(evenFooterXml).toContain('w:leftChars="100"')
    expect(evenFooterXml).toContain('宋体')
    expect(evenFooterXml).toContain('w:val="28"')

    const inspect = await inspectDocxBuffer(fixed.buffer, 'fixed.docx', GBT9704_TEMPLATE)
    expect(inspect.page.hasFooterPageNumber).toBe(true)
    expect(inspect.page.pageNumberDuplex).toBe(true)
    expect(inspect.page.pageNumberFont).toBe('宋体')
    expect(inspect.page.pageNumberSizePt).toBe(14)
    expect(inspect.page.pageNumberDuplicate).toBe(false)

    // Re-running fixes should replace cleanly without duplicating page numbers
    const fixedTwice = await applyDocxFixesAndEdits(fixed.buffer, {
      template: GBT9704_TEMPLATE,
      applyFormatFixes: true,
      outputMode: 'clean',
      outputFilePathForReport: 'fixed2.docx',
    })
    const inspect2 = await inspectDocxBuffer(fixedTwice.buffer, 'fixed2.docx', GBT9704_TEMPLATE)
    expect(inspect2.page.pageNumberDuplicate).toBe(false)
    expect(inspect2.page.pageNumberCount).toBe(1)
  })
})
