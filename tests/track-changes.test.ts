import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { createDefectiveGovdocBuffer } from './fixtures.ts'
import { applyDocxFixesAndEdits } from '../src/ooxml/gbt9704-fixer.ts'
import { inspectDocxBuffer } from '../src/ooxml/gbt9704-rules.ts'
import { GBT9704_TEMPLATE } from '../src/ooxml/templates.ts'
import { locateSelectionParagraph } from '../src/host/ai-optimizer.ts'
import { revertTrackedChangesToOriginalBuffer } from '../src/ooxml/track-changes.ts'
import {
  directChildren,
  firstDirectChild,
  getBodyParagraphs,
  isElement,
  loadDocx,
  localNameOf,
  W_NS,
  type XmlElement,
} from '../src/ooxml/docx-io.ts'

async function createMixedBoldParagraphDocx(runsXml: string): Promise<Uint8Array> {
  const zip = new JSZip()
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  )
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  )
  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>`,
  )
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="${W_NS}">
  <w:body>
    <w:p>${runsXml}</w:p>
  </w:body>
</w:document>`,
  )
  return zip.generateAsync({ type: 'uint8array' })
}

function collectRunBoldInfo(pEl: XmlElement): Array<{ container: string; text: string; bold: boolean }> {
  const out: Array<{ container: string; text: string; bold: boolean }> = []
  const inspectRun = (rEl: XmlElement, container: string): void => {
    const rPr = firstDirectChild(rEl, 'rPr')
    const hasB = rPr ? firstDirectChild(rPr, 'b') !== undefined : false
    const text = [
      ...directChildren(rEl, 't').map(t => t.textContent ?? ''),
      ...directChildren(rEl, 'delText').map(t => t.textContent ?? ''),
    ].join('')
    if (text) out.push({ container, text, bold: hasB })
  }
  for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
    if (!isElement(child)) continue
    const name = localNameOf(child)
    if (name === 'r') inspectRun(child, 'r')
    else if (name === 'ins' || name === 'del') {
      for (const r of directChildren(child, 'r')) inspectRun(r, name)
    }
  }
  return out
}

describe('Track Changes, Comments & Selection Range Write-Back', () => {
  it('writes range-scoped Track Changes (<w:del>/<w:ins>) and Word Comments (comments.xml) with valid rels', async () => {
    const buf = await createDefectiveGovdocBuffer()
    const inspectBefore = await inspectDocxBuffer(buf, 'notice.docx', GBT9704_TEMPLATE)

    // Locate a substring selection just like cursor selection in DocxReviewer
    const located = locateSelectionParagraph(
      inspectBefore.paragraphs,
      '要抓紧把各部门的数据都打通,让大家办事少跑腿',
    )
    expect(located.paragraphIndex).toBe(3)

    const res = await applyDocxFixesAndEdits(buf, {
      template: GBT9704_TEMPLATE,
      applyFormatFixes: false,
      outputMode: 'track-changes',
      authorName: '测试校审员',
      outputFilePathForReport: 'notice_optimized.docx',
      suggestions: [
        {
          paragraphIndex: located.paragraphIndex,
          targetSpan: located.matchedSpan,
          originalText: located.originalParagraph,
          suggestedText: '着力推进跨部门数据互联互通，切实提升政务服务便捷度',
          reason: '[AI 润色] 去除口语化表达，增强公文庄重感。',
          action: 'track-changes',
        },
      ],
    })

    expect(res.contentEditsApplied).toBe(1)
    expect(res.commentsAdded).toBe(1)

    const zip = await JSZip.loadAsync(res.buffer)
    const docXml = await zip.file('word/document.xml')!.async('string')
    const commentsXml = await zip.file('word/comments.xml')!.async('string')
    const relsXml = await zip.file('word/_rels/document.xml.rels')!.async('string')
    const ctXml = await zip.file('[Content_Types].xml')!.async('string')

    // Track changes elements present and surrounding unchanged text preserved
    expect(docXml).toContain('<w:del ')
    expect(docXml).toContain('<w:ins ')
    expect(docXml).toContain('为深入贯彻数字政府建设部署')
    expect(docXml).toContain('着力推进跨')
    expect(docXml).toContain('切实提升政务服务便捷度')
    expect(res.inspectAfter.paragraphs[3]!.text).toContain('着力推进跨部门数据互联互通，切实提升政务服务便捷度')
    expect(docXml).toContain('<w:commentRangeStart ')
    expect(docXml).toContain('<w:commentReference ')

    // Comments part + relationships + content types properly registered
    expect(commentsXml).toContain('去除口语化表达')
    expect(commentsXml).toContain('测试校审员')
    expect(relsXml).toContain('comments.xml')
    expect(ctXml).toContain('/word/comments.xml')

    // Subsequent inspection reads the comment, tracked change flag, and structured original/revised segments cleanly
    expect(res.inspectAfter.comments.length).toBe(1)
    expect(res.inspectAfter.comments[0]!.author).toBe('测试校审员')
    const para3 = res.inspectAfter.paragraphs[3]!
    expect(para3.hasTrackedChanges).toBe(true)
    expect(para3.originalText).toContain('要抓紧把各部门的数据都打通,让大家办事少跑腿')
    expect(para3.revisedText).toContain('着力推进跨部门数据互联互通，切实提升政务服务便捷度')
    expect(para3.segments.some(s => s.kind === 'del')).toBe(true)
    expect(para3.segments.some(s => s.kind === 'ins')).toBe(true)

    // Reverting Track Changes back to clean original for authentic left-pane Word preview
    const revertedBuf = await revertTrackedChangesToOriginalBuffer(res.buffer)
    const revertedInspect = await inspectDocxBuffer(revertedBuf, 'orig_preview.docx', GBT9704_TEMPLATE)
    expect(revertedInspect.paragraphs[3]!.hasTrackedChanges).toBe(false)
    expect(revertedInspect.paragraphs[3]!.text).toContain('要抓紧把各部门的数据都打通,让大家办事少跑腿')
    expect(revertedInspect.paragraphs[3]!.text).not.toContain('着力推进跨部门数据互联互通')
  })

  it('supports comment-only mode (for verification) without altering paragraph text', async () => {
    const buf = await createDefectiveGovdocBuffer()
    const res = await applyDocxFixesAndEdits(buf, {
      template: GBT9704_TEMPLATE,
      applyFormatFixes: false,
      outputMode: 'track-changes',
      outputFilePathForReport: 'notice_optimized.docx',
      suggestions: [
        {
          paragraphIndex: 3,
          targetSpan: '数字政府建设部署',
          originalText: '',
          suggestedText: '数字政府建设部署',
          reason: '[核实查验] 请确认是否需注明具体政策发文名称与文号。',
          action: 'comment-only',
        },
      ],
    })

    expect(res.contentEditsApplied).toBe(0)
    expect(res.commentsAdded).toBe(1)
    expect(res.inspectAfter.paragraphs[3]!.text).toContain('数字政府建设部署')
    expect(res.inspectAfter.comments[0]!.text).toContain('政策发文名称与文号')
  })

  it('preserves bold lead-in run without leaking <w:b/> to normal body runs during Track Changes, clean replace, and span comments', async () => {
    const mixedRunsXml = `
      <w:r>
        <w:rPr><w:rFonts w:eastAsia="仿宋" w:ascii="Times New Roman"/><w:b/><w:sz w:val="32"/></w:rPr>
        <w:t xml:space="preserve">基本信息： </w:t>
      </w:r>
      <w:r>
        <w:rPr><w:rFonts w:eastAsia="仿宋" w:ascii="Times New Roman"/><w:sz w:val="32"/></w:rPr>
        <w:t>前身是成立于1958年的洛阳轴承研究所，现为中国机械工业集团有限公司下属的科技型企业。</w:t>
      </w:r>
    `
    const buf = await createMixedBoldParagraphDocx(mixedRunsXml)

    // 1) Track Changes deleting space + redundant "的" and inserting new word
    const trackedRes = await applyDocxFixesAndEdits(buf, {
      template: GBT9704_TEMPLATE,
      applyFormatFixes: false,
      outputMode: 'track-changes',
      authorName: '润色员',
      outputFilePathForReport: 'mixed_tracked.docx',
      suggestions: [
        {
          paragraphIndex: 0,
          originalText: '基本信息： 前身是成立于1958年的洛阳轴承研究所，现为中国机械工业集团有限公司下属的科技型企业。',
          suggestedText: '基本信息：该所前身是成立于1958年的洛阳轴承研究所，现为中国机械工业集团有限公司下属科技型企业。',
          reason: '精简冗余助词并补充主语',
          action: 'track-changes',
        },
      ],
    })

    const trackedHandle = await loadDocx(trackedRes.buffer)
    const trackedRuns = collectRunBoldInfo(getBodyParagraphs(trackedHandle.documentXml)[0]!)
    const leadIn = trackedRuns.find(r => r.text === '基本信息：')
    const insertedSubject = trackedRuns.find(r => r.container === 'ins' && r.text === '该所')
    const bodyRun = trackedRuns.find(r => r.container === 'r' && r.text.includes('前身是成立于1958年'))
    const deletedDe = trackedRuns.find(r => r.container === 'del' && r.text === '的')
    const tailRun = trackedRuns.find(r => r.container === 'r' && r.text.includes('科技型企业'))

    expect(leadIn?.bold).toBe(true)
    expect(insertedSubject?.bold).toBe(false)
    expect(bodyRun?.bold).toBe(false)
    expect(deletedDe?.bold).toBe(false)
    expect(tailRun?.bold).toBe(false)

    // 2) Clean replacement mode also preserves bold lead-in only
    const cleanRes = await applyDocxFixesAndEdits(buf, {
      template: GBT9704_TEMPLATE,
      applyFormatFixes: false,
      outputMode: 'clean',
      outputFilePathForReport: 'mixed_clean.docx',
      suggestions: [
        {
          paragraphIndex: 0,
          originalText: '基本信息： 前身是成立于1958年的洛阳轴承研究所，现为中国机械工业集团有限公司下属的科技型企业。',
          suggestedText: '基本信息：前身是成立于1958年的洛阳轴承研究所，现为中国机械工业集团有限公司下属科技型企业。',
          action: 'replace',
        },
      ],
    })
    const cleanHandle = await loadDocx(cleanRes.buffer)
    const cleanRuns = collectRunBoldInfo(getBodyParagraphs(cleanHandle.documentXml)[0]!)
    expect(cleanRuns.find(r => r.text === '基本信息：')?.bold).toBe(true)
    expect(cleanRuns.filter(r => r.text !== '基本信息：').every(r => !r.bold)).toBe(true)

    // 3) Span-scoped comment-only mode also preserves bold lead-in only
    const commentRes = await applyDocxFixesAndEdits(buf, {
      template: GBT9704_TEMPLATE,
      applyFormatFixes: false,
      outputMode: 'track-changes',
      outputFilePathForReport: 'mixed_comment.docx',
      suggestions: [
        {
          paragraphIndex: 0,
          targetSpan: '洛阳轴承研究所',
          originalText: '',
          suggestedText: '洛阳轴承研究所',
          reason: '[核实] 请核对成立年份与机构全称。',
          action: 'comment-only',
        },
      ],
    })
    const commentHandle = await loadDocx(commentRes.buffer)
    const commentRuns = collectRunBoldInfo(getBodyParagraphs(commentHandle.documentXml)[0]!)
    expect(commentRuns.find(r => r.text.includes('基本信息：'))?.bold).toBe(true)
    expect(commentRuns.find(r => r.text === '洛阳轴承研究所')?.bold).toBe(false)
    expect(commentRuns.find(r => r.text.includes('科技型企业'))?.bold).toBe(false)
  })
})
