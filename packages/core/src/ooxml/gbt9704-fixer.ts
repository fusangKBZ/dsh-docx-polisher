import type {
  DiagnosticCategory,
  FormatTemplate,
  HeadingLevelRule,
  InspectResult,
  ParagraphRole,
} from '../types.ts'
import { convertChineseDateToArabic, fixCjkPunctuation } from '../inspect/snapshot-inspector.ts'
import {
  createWElement,
  directChildren,
  ensureContentTypeOverride,
  ensureDocumentRel,
  ensureOrderedWChild,
  extractParagraphText,
  firstDirectChild,
  FOOTER_CONTENT_TYPE,
  FOOTER_REL_TYPE,
  getBodyElement,
  getBodyParagraphs,
  hasNonTextMediaInRun,
  isElement,
  loadDocx,
  localNameOf,
  mmToTwips,
  parseXml,
  PPR_ORDER,
  ptToHalfPoints,
  ptToTwips,
  R_NS,
  removeWAttr,
  RPR_ORDER,
  saveDocx,
  SECTPR_ORDER,
  serializeXml,
  setWAttr,
  W_NS,
  type DocxHandle,
  type XmlDocument,
  type XmlElement,
} from './docx-io.ts'
import { classifyParagraphs, inspectDocxHandle } from './gbt9704-rules.ts'
import { PAPER_DIMENSIONS_MM } from './templates.ts'
import { addParagraphComment, applyParagraphTextEdit } from './track-changes.ts'

export interface ContentSuggestionEdit {
  paragraphIndex: number
  targetSpan?: string
  originalText: string
  suggestedText: string
  reason?: string
  action: 'track-changes' | 'comment-only' | 'replace'
}

export interface FixAndEditOptions {
  template: FormatTemplate
  applyFormatFixes: boolean
  fixCategories?: DiagnosticCategory[]
  suggestions?: ContentSuggestionEdit[]
  outputMode: 'track-changes' | 'clean'
  addFormatComments?: boolean
  authorName?: string
  outputFilePathForReport: string
}

export interface FixAndEditResult {
  buffer: Uint8Array
  formatFixesApplied: number
  contentEditsApplied: number
  commentsAdded: number
  inspectAfter: InspectResult
}

export { convertChineseDateToArabic }

function applyRunFormatting(
  doc: XmlDocument,
  rEl: XmlElement,
  spec: { zhFont: string; enFont: string; fontSizePt: number; bold: boolean },
): void {
  if (hasNonTextMediaInRun(rEl)) return
  const rPr = ensureOrderedWChild(doc, rEl, 'rPr', RPR_ORDER)
  const rFonts = ensureOrderedWChild(doc, rPr, 'rFonts', RPR_ORDER)
  setWAttr(rFonts, 'eastAsia', spec.zhFont)
  setWAttr(rFonts, 'ascii', spec.enFont)
  setWAttr(rFonts, 'hAnsi', spec.enFont)
  setWAttr(rFonts, 'cs', spec.enFont)

  const szVal = String(ptToHalfPoints(spec.fontSizePt))
  const sz = ensureOrderedWChild(doc, rPr, 'sz', RPR_ORDER)
  setWAttr(sz, 'val', szVal)
  const szCs = ensureOrderedWChild(doc, rPr, 'szCs', RPR_ORDER)
  setWAttr(szCs, 'val', szVal)

  const existingB = firstDirectChild(rPr, 'b')
  if (spec.bold) {
    const b = ensureOrderedWChild(doc, rPr, 'b', RPR_ORDER)
    removeWAttr(b, 'val')
  } else if (existingB) {
    rPr.removeChild(existingB)
  }
}

function applyParagraphFormatting(
  doc: XmlDocument,
  pEl: XmlElement,
  spec: {
    zhFont: string
    enFont: string
    fontSizePt: number
    bold: boolean
    align: string
    firstLineChars: number
    lineRule: 'exact' | 'multiple'
    lineValue: number
    spaceBeforePt?: number
    spaceAfterPt?: number
  },
): void {
  const pPr = ensureOrderedWChild(doc, pEl, 'pPr', PPR_ORDER)

  // Spacing
  const spacing = ensureOrderedWChild(doc, pPr, 'spacing', PPR_ORDER)
  if (spec.lineRule === 'exact') {
    setWAttr(spacing, 'line', String(ptToTwips(spec.lineValue)))
    setWAttr(spacing, 'lineRule', 'exact')
  } else {
    setWAttr(spacing, 'line', String(Math.round(spec.lineValue * 240)))
    setWAttr(spacing, 'lineRule', 'auto')
  }
  setWAttr(spacing, 'before', String(ptToTwips(spec.spaceBeforePt ?? 0)))
  setWAttr(spacing, 'after', String(ptToTwips(spec.spaceAfterPt ?? 0)))

  // Indent
  const ind = ensureOrderedWChild(doc, pPr, 'ind', PPR_ORDER)
  if (spec.firstLineChars > 0) {
    setWAttr(ind, 'firstLineChars', String(Math.round(spec.firstLineChars * 100)))
    setWAttr(ind, 'firstLine', String(ptToTwips(spec.firstLineChars * spec.fontSizePt)))
  } else {
    setWAttr(ind, 'firstLineChars', '0')
    setWAttr(ind, 'firstLine', '0')
  }
  removeWAttr(ind, 'hanging')
  removeWAttr(ind, 'hangingChars')

  // Alignment
  const jc = ensureOrderedWChild(doc, pPr, 'jc', PPR_ORDER)
  setWAttr(jc, 'val', spec.align)

  // Paragraph mark rPr + all runs
  const pRPr = ensureOrderedWChild(doc, pPr, 'rPr', PPR_ORDER)
  const pRFonts = ensureOrderedWChild(doc, pRPr, 'rFonts', RPR_ORDER)
  setWAttr(pRFonts, 'eastAsia', spec.zhFont)
  setWAttr(pRFonts, 'ascii', spec.enFont)
  setWAttr(pRFonts, 'hAnsi', spec.enFont)
  const pSz = ensureOrderedWChild(doc, pRPr, 'sz', RPR_ORDER)
  setWAttr(pSz, 'val', String(ptToHalfPoints(spec.fontSizePt)))

  for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
    if (!isElement(child)) continue
    const name = localNameOf(child)
    if (name === 'r') {
      applyRunFormatting(doc, child, spec)
    } else if (name === 'ins' || name === 'del') {
      for (const r of directChildren(child, 'r')) {
        applyRunFormatting(doc, r, spec)
      }
    }
  }
}

function fixPageSetup(handle: DocxHandle, template: FormatTemplate): number {
  const doc = handle.documentXml
  const body = getBodyElement(doc)
  let sectPr = firstDirectChild(body, 'sectPr')
  if (!sectPr) {
    sectPr = createWElement(doc, 'sectPr')
    body.appendChild(sectPr)
  }

  const dims = PAPER_DIMENSIONS_MM[template.page.paperSize]
  const pgSz = ensureOrderedWChild(doc, sectPr, 'pgSz', SECTPR_ORDER)
  setWAttr(pgSz, 'w', String(mmToTwips(dims.widthMm)))
  setWAttr(pgSz, 'h', String(mmToTwips(dims.heightMm)))

  const pgMar = ensureOrderedWChild(doc, sectPr, 'pgMar', SECTPR_ORDER)
  setWAttr(pgMar, 'top', String(mmToTwips(template.page.marginTopMm)))
  setWAttr(pgMar, 'bottom', String(mmToTwips(template.page.marginBottomMm)))
  setWAttr(pgMar, 'left', String(mmToTwips(template.page.marginLeftMm)))
  setWAttr(pgMar, 'right', String(mmToTwips(template.page.marginRightMm)))
  setWAttr(pgMar, 'header', String(mmToTwips(15)))
  setWAttr(pgMar, 'footer', String(mmToTwips(17.5)))
  setWAttr(pgMar, 'gutter', '0')

  if (template.page.enableDocGrid) {
    const docGrid = ensureOrderedWChild(doc, sectPr, 'docGrid', SECTPR_ORDER)
    setWAttr(docGrid, 'type', 'linesAndChars')
    // Approx linePitch for 22 lines in GB/T 9704 printable height (225mm / 22 ≈ 29pt)
    const printableMm = dims.heightMm - template.page.marginTopMm - template.page.marginBottomMm
    const linePitchTwips = Math.round(mmToTwips(printableMm) / Math.max(1, template.page.gridLinesPerPage))
    setWAttr(docGrid, 'linePitch', String(linePitchTwips))
    setWAttr(docGrid, 'charSpace', '0')
  }

  return 1
}

const SETTINGS_REL_TYPE =
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings'
const SETTINGS_CONTENT_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml'

async function setEvenAndOddHeadersSetting(handle: DocxHandle, enabled: boolean): Promise<void> {
  const existing = handle.zip.file('word/settings.xml')
  let settingsDoc: XmlDocument
  if (existing) {
    settingsDoc = parseXml(await existing.async('string'))
  } else {
    if (!enabled) return
    settingsDoc = parseXml(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="${W_NS}"/>`,
    )
    ensureContentTypeOverride(handle.contentTypesXml, '/word/settings.xml', SETTINGS_CONTENT_TYPE)
    ensureDocumentRel(handle.documentRelsXml, SETTINGS_REL_TYPE, 'settings.xml')
  }

  const root = settingsDoc.documentElement
  if (!root) return
  const existingNode = firstDirectChild(root, 'evenAndOddHeaders')
  if (enabled && !existingNode) {
    const node = createWElement(settingsDoc, 'evenAndOddHeaders')
    root.appendChild(node)
  } else if (!enabled && existingNode) {
    root.removeChild(existingNode)
  }
  handle.zip.file('word/settings.xml', serializeXml(settingsDoc))
}

function buildStandardFooterXml(opts: {
  isGbt: boolean
  font: string
  sizePt: number
  align: 'left' | 'center' | 'right'
  indentSide: 'left' | 'right' | 'none'
}): XmlDocument {
  const sizeHp = String(ptToHalfPoints(opts.sizePt))
  const indentTwips = String(ptToTwips(opts.sizePt))
  const indXml = opts.indentSide === 'right'
    ? `<w:ind w:rightChars="100" w:right="${indentTwips}"/>`
    : opts.indentSide === 'left'
      ? `<w:ind w:leftChars="100" w:left="${indentTwips}"/>`
      : ''
  const rPrXml = `<w:rPr><w:rFonts w:ascii="${opts.font}" w:hAnsi="${opts.font}" w:eastAsia="${opts.font}" w:cs="${opts.font}"/><w:sz w:val="${sizeHp}"/><w:szCs w:val="${sizeHp}"/></w:rPr>`

  return parseXml(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="${W_NS}">
  <w:p>
    <w:pPr>${indXml}<w:jc w:val="${opts.align}"/>${rPrXml}</w:pPr>
    ${opts.isGbt ? `<w:r>${rPrXml}<w:t xml:space="preserve">— </w:t></w:r>` : ''}
    <w:r>${rPrXml}<w:fldChar w:fldCharType="begin"/></w:r>
    <w:r>${rPrXml}<w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
    <w:r>${rPrXml}<w:fldChar w:fldCharType="separate"/></w:r>
    <w:r>${rPrXml}<w:t>1</w:t></w:r>
    <w:r>${rPrXml}<w:fldChar w:fldCharType="end"/></w:r>
    ${opts.isGbt ? `<w:r>${rPrXml}<w:t xml:space="preserve"> —</w:t></w:r>` : ''}
  </w:p>
</w:ftr>`,
  )
}

async function ensureFooterPageNumber(handle: DocxHandle, template: FormatTemplate): Promise<number> {
  if (template.page.pageNumberStyle === 'none') return 0

  const isGbt = template.page.pageNumberStyle === 'gbt'
  const isDuplex = template.page.pageNumberDuplex ?? isGbt
  const font = template.page.pageNumberFont ?? (isGbt ? '宋体' : template.body.enFont)
  const sizePt = template.page.pageNumberSizePt ?? (isGbt ? 14 : 10.5)

  const doc = handle.documentXml
  const body = getBodyElement(doc)
  const sectPr = firstDirectChild(body, 'sectPr') ?? (() => {
    const el = createWElement(doc, 'sectPr')
    body.appendChild(el)
    return el
  })()

  // Remove stale footerReference entries so we never produce duplicate or mismatched footers
  for (const oldRef of directChildren(sectPr, 'footerReference')) {
    sectPr.removeChild(oldRef)
  }

  // Clean orphaned footer XML parts before writing fresh canonical footer(s)
  for (const key of Object.keys(handle.zip.files)) {
    if (/^word\/footer\d*\.xml$/i.test(key)) {
      handle.zip.remove(key)
    }
  }

  await setEvenAndOddHeadersSetting(handle, isDuplex)

  const insertFooterRef = (type: 'default' | 'even', rId: string): void => {
    const ref = createWElement(doc, 'footerReference')
    setWAttr(ref, 'type', type)
    ref.setAttributeNS(R_NS, 'r:id', rId)
    const firstChild = sectPr.firstChild
    if (firstChild) sectPr.insertBefore(ref, firstChild)
    else sectPr.appendChild(ref)
  }

  if (isDuplex) {
    // Odd pages (default): right-aligned with 1-char right indent; Even pages: left-aligned with 1-char left indent
    const oddDoc = buildStandardFooterXml({ isGbt, font, sizePt, align: 'right', indentSide: 'right' })
    const evenDoc = buildStandardFooterXml({ isGbt, font, sizePt, align: 'left', indentSide: 'left' })

    handle.zip.file('word/footer1.xml', serializeXml(oddDoc))
    ensureContentTypeOverride(handle.contentTypesXml, '/word/footer1.xml', FOOTER_CONTENT_TYPE)
    const oddRelId = ensureDocumentRel(handle.documentRelsXml, FOOTER_REL_TYPE, 'footer1.xml')

    handle.zip.file('word/footer2.xml', serializeXml(evenDoc))
    ensureContentTypeOverride(handle.contentTypesXml, '/word/footer2.xml', FOOTER_CONTENT_TYPE)
    const evenRelId = ensureDocumentRel(handle.documentRelsXml, FOOTER_REL_TYPE, 'footer2.xml')

    insertFooterRef('even', evenRelId)
    insertFooterRef('default', oddRelId)
  } else {
    const centerDoc = buildStandardFooterXml({ isGbt, font, sizePt, align: 'center', indentSide: 'none' })
    handle.zip.file('word/footer1.xml', serializeXml(centerDoc))
    ensureContentTypeOverride(handle.contentTypesXml, '/word/footer1.xml', FOOTER_CONTENT_TYPE)
    const relId = ensureDocumentRel(handle.documentRelsXml, FOOTER_REL_TYPE, 'footer1.xml')
    insertFooterRef('default', relId)
  }

  return 1
}

function getHeadingRuleForRole(template: FormatTemplate, role: ParagraphRole): HeadingLevelRule | undefined {
  if (role === 'title') return template.headings.find(h => h.level === 0)
  if (role === 'heading1') return template.headings.find(h => h.level === 1)
  if (role === 'heading2') return template.headings.find(h => h.level === 2)
  if (role === 'heading3') return template.headings.find(h => h.level === 3)
  if (role === 'heading4') return template.headings.find(h => h.level === 4)
  return undefined
}

export async function applyDocxFixesAndEdits(
  buffer: Uint8Array | ArrayBuffer,
  options: FixAndEditOptions,
): Promise<FixAndEditResult> {
  const handle = await loadDocx(buffer)
  const { template } = options
  const author = options.authorName?.trim() || template.output.authorName || 'DSH公文助手'
  const dateIso = new Date().toISOString()
  const addFormatComments = options.addFormatComments ?? template.output.addFormatComments
  const allowedCategories = options.fixCategories ? new Set(options.fixCategories) : undefined
  const allowCat = (cat: DiagnosticCategory): boolean => !allowedCategories || allowedCategories.has(cat)

  let formatFixesApplied = 0
  let contentEditsApplied = 0
  let commentsAdded = 0

  // Capture initial paragraph list before removing any blank lines so indices match user/AI references
  const initialParagraphs = getBodyParagraphs(handle.documentXml)
  const rawTexts = initialParagraphs.map(extractParagraphText)
  const roles = classifyParagraphs(rawTexts, template)

  // Step A: Apply content suggestions FIRST while original paragraph indices are 100% stable!
  if (options.suggestions && options.suggestions.length > 0) {
    for (const edit of options.suggestions) {
      const pEl = initialParagraphs[edit.paragraphIndex]
      if (!pEl) continue
      if (edit.action === 'comment-only') {
        const text = edit.reason?.trim() || edit.suggestedText
        if (text) {
          addParagraphComment(handle, pEl, text, {
            author,
            dateIso,
            targetSpan: edit.targetSpan,
          })
          commentsAdded++
        }
        continue
      }
      const mode = edit.action === 'replace' || options.outputMode === 'clean' ? 'clean' : 'track-changes'
      const res = applyParagraphTextEdit(handle, pEl, {
        targetSpan: edit.targetSpan,
        newText: edit.suggestedText,
        mode,
        author,
        dateIso,
        comment: edit.reason,
      })
      if (res.changed) contentEditsApplied++
      if (res.commentId !== undefined) commentsAdded++
    }
  }

  // Step B: Apply format rules if requested
  if (options.applyFormatFixes) {
    if (allowCat('page')) {
      formatFixesApplied += fixPageSetup(handle, template)
    }
    if (allowCat('page-number') && template.rules.autoInsertPageNumbers) {
      formatFixesApplied += await ensureFooterPageNumber(handle, template)
    }

    const toRemoveBlanks: XmlElement[] = []
    let consecutiveBlanks = 0

    for (let i = 0; i < initialParagraphs.length; i++) {
      const pEl = initialParagraphs[i]!
      const role = roles[i] ?? 'body'
      if (role === 'blank') {
        consecutiveBlanks++
        if (allowCat('spacing') && template.rules.removeExcessBlankParagraphs && consecutiveBlanks >= 2) {
          toRemoveBlanks.push(pEl)
          formatFixesApplied++
        }
        continue
      }
      consecutiveBlanks = 0

      // Clean text-level format defects (without wiping tracked changes if already edited above)
      const hasContentEdit = (options.suggestions ?? []).some(s => s.paragraphIndex === i && s.action !== 'comment-only')
      if (!hasContentEdit) {
        const curText = extractParagraphText(pEl)
        let fixedText = curText

        if (allowCat('spacing') && template.rules.cleanManualIndentSpaces) {
          fixedText = fixedText.replace(/^[\u0020\u3000\t]+/, '')
        }
        if (allowCat('punctuation') && template.rules.fixFullWidthPunctuation) {
          fixedText = fixCjkPunctuation(fixedText)
        }
        if (allowCat('heading') && template.category === 'govdoc') {
          if (role === 'heading2') {
            fixedText = fixedText.replace(/^\(([一二三四五六七八九十百千]+)\)/, '（$1）')
          } else if (role === 'heading3') {
            fixedText = fixedText.replace(/^(\d+)、/, '$1.')
          } else if (role === 'heading4') {
            fixedText = fixedText.replace(/^\((\d+)\)/, '（$1）')
          }
        }
        if (allowCat('salutation') && role === 'salutation' && template.salutation.requireFullWidthColon) {
          fixedText = fixedText.replace(/:$/, '：')
        }
        if (allowCat('date') && role === 'date' && template.rules.normalizeArabicDate) {
          fixedText = convertChineseDateToArabic(fixedText)
        }
        const hRule = getHeadingRuleForRole(template, role)
        if (hRule?.forbidTrailingPunctuation && (allowCat('title') || allowCat('heading'))) {
          fixedText = fixedText.replace(/[。，、；：！？.,;:!?]+$/, '')
        }

        if (fixedText !== curText) {
          const editRes = applyParagraphTextEdit(handle, pEl, {
            newText: fixedText,
            mode: options.outputMode,
            author,
            dateIso,
            comment: addFormatComments ? `按「${template.name}」规范修正标点/序号/空格格式` : undefined,
          })
          if (editRes.changed) formatFixesApplied++
          if (editRes.commentId !== undefined) commentsAdded++
        }
      }

      // Apply paragraph & run visual styling
      const hRule = getHeadingRuleForRole(template, role)
      if (hRule && ((role === 'title' && allowCat('title')) || (role !== 'title' && allowCat('heading')))) {
        applyParagraphFormatting(handle.documentXml, pEl, {
          zhFont: hRule.zhFont,
          enFont: hRule.enFont,
          fontSizePt: hRule.fontSizePt,
          bold: hRule.bold,
          align: hRule.align,
          firstLineChars: hRule.firstLineChars,
          lineRule: template.body.lineRule,
          lineValue: template.body.lineValue,
          spaceBeforePt: hRule.spaceBeforePt,
          spaceAfterPt: hRule.spaceAfterPt,
        })
        formatFixesApplied++
        if (addFormatComments && role === 'title') {
          addParagraphComment(
            handle,
            pEl,
            `已按「${template.name}」规范主标题格式：${hRule.zhFont} ${hRule.fontSizePt}pt ${hRule.align === 'center' ? '居中' : hRule.align}。`,
            { author, dateIso },
          )
          commentsAdded++
        }
      } else if (role === 'salutation' && template.salutation.enabled && allowCat('salutation')) {
        applyParagraphFormatting(handle.documentXml, pEl, {
          zhFont: template.salutation.zhFont,
          enFont: template.body.enFont,
          fontSizePt: template.salutation.fontSizePt,
          bold: false,
          align: 'left',
          firstLineChars: template.salutation.firstLineChars,
          lineRule: template.body.lineRule,
          lineValue: template.body.lineValue,
        })
        formatFixesApplied++
      } else if ((role === 'date' || role === 'signature') && (allowCat('date') || allowCat('body'))) {
        applyParagraphFormatting(handle.documentXml, pEl, {
          zhFont: template.body.zhFont,
          enFont: template.body.enFont,
          fontSizePt: template.body.fontSizePt,
          bold: false,
          align: 'right',
          firstLineChars: 0,
          lineRule: template.body.lineRule,
          lineValue: template.body.lineValue,
        })
        formatFixesApplied++
      } else if ((role === 'body' || role === 'attachment') && allowCat('body')) {
        applyParagraphFormatting(handle.documentXml, pEl, {
          zhFont: template.body.zhFont,
          enFont: template.body.enFont,
          fontSizePt: template.body.fontSizePt,
          bold: false,
          align: template.body.align,
          firstLineChars: template.body.firstLineChars,
          lineRule: template.body.lineRule,
          lineValue: template.body.lineValue,
          spaceBeforePt: template.body.spaceBeforePt,
          spaceAfterPt: template.body.spaceAfterPt,
        })
        formatFixesApplied++
      }
    }

    const body = getBodyElement(handle.documentXml)
    for (const blankEl of toRemoveBlanks) {
      if (blankEl.parentNode === body) body.removeChild(blankEl)
    }
  }

  const outBytes = await saveDocx(handle)
  const inspectAfter = await inspectDocxHandle(
    await loadDocx(outBytes),
    options.outputFilePathForReport,
    template,
  )

  return {
    buffer: outBytes,
    formatFixesApplied,
    contentEditsApplied,
    commentsAdded,
    inspectAfter,
  }
}
