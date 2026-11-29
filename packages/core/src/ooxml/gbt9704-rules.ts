import type {
  DocxCommentRecord,
  FormatTemplate,
  InspectResult,
  PageSetupInfo,
  ParsedParagraph,
} from '../types.ts'
import {
  classifyParagraphs,
  inspectDocumentSnapshot,
} from '../inspect/snapshot-inspector.ts'
import {
  directChildren,
  extractParagraphRevision,
  extractParagraphText,
  firstDirectChild,
  getBodyElement,
  getBodyParagraphs,
  getWAttr,
  isElement,
  loadDocx,
  localNameOf,
  readParagraphFormatting,
  twipsToMm,
  type DocxHandle,
  type XmlElement,
  type XmlNode,
} from './docx-io.ts'
import { cloneTemplate, findBuiltinTemplate } from './templates.ts'

export { classifyParagraphs }

async function readPageSetup(handle: DocxHandle): Promise<PageSetupInfo> {
  const body = getBodyElement(handle.documentXml)
  const sectPr = firstDirectChild(body, 'sectPr')
  let widthMm: number | undefined
  let heightMm: number | undefined
  let marginTopMm: number | undefined
  let marginBottomMm: number | undefined
  let marginLeftMm: number | undefined
  let marginRightMm: number | undefined

  if (sectPr) {
    const pgSz = firstDirectChild(sectPr, 'pgSz')
    if (pgSz) {
      const w = Number(getWAttr(pgSz, 'w'))
      const h = Number(getWAttr(pgSz, 'h'))
      if (Number.isFinite(w) && w > 0) widthMm = twipsToMm(w)
      if (Number.isFinite(h) && h > 0) heightMm = twipsToMm(h)
    }
    const pgMar = firstDirectChild(sectPr, 'pgMar')
    if (pgMar) {
      const t = Number(getWAttr(pgMar, 'top'))
      const b = Number(getWAttr(pgMar, 'bottom'))
      const l = Number(getWAttr(pgMar, 'left'))
      const r = Number(getWAttr(pgMar, 'right'))
      if (Number.isFinite(t)) marginTopMm = twipsToMm(t)
      if (Number.isFinite(b)) marginBottomMm = twipsToMm(b)
      if (Number.isFinite(l)) marginLeftMm = twipsToMm(l)
      if (Number.isFinite(r)) marginRightMm = twipsToMm(r)
    }
  }

  let hasFooterPageNumber = false
  let pageNumberDuplex: boolean | undefined
  let pageNumberFont: string | undefined
  let pageNumberSizePt: number | undefined
  let pageNumberCount = 0
  let pageNumberDuplicate = false

  const settingsFile = handle.zip.file('word/settings.xml')
  if (settingsFile) {
    const settingsXml = await settingsFile.async('string')
    pageNumberDuplex = /<w:evenAndOddHeaders(?:\s[^>]*)?(?:\/>|>)/i.test(settingsXml)
  } else {
    pageNumberDuplex = false
  }

  const footerFiles = Object.keys(handle.zip.files).filter(k => /^word\/footer\d*\.xml$/i.test(k))
  for (const fname of footerFiles) {
    const file = handle.zip.file(fname)
    if (!file) continue
    const xml = await file.async('string')
    const pageMatches = xml.match(/\bPAGE\b|<w:pgNum\b/gi)
    if (pageMatches && pageMatches.length > 0) {
      hasFooterPageNumber = true
      pageNumberCount = Math.max(pageNumberCount, pageMatches.length)
      if (pageMatches.length > 1) pageNumberDuplicate = true
      if (!pageNumberFont) {
        const fontMatch = /w:eastAsia="([^"]+)"|w:ascii="([^"]+)"/i.exec(xml)
        pageNumberFont = fontMatch?.[1] || fontMatch?.[2]
      }
      if (pageNumberSizePt === undefined) {
        const szMatch = /<w:sz\s+[^>]*w:val="(\d+)"/i.exec(xml)
        if (szMatch) {
          const hp = Number(szMatch[1])
          if (Number.isFinite(hp) && hp > 0) {
            pageNumberSizePt = Math.round((hp / 2) * 10) / 10
          }
        }
      }
    }
  }

  return {
    widthMm,
    heightMm,
    marginTopMm,
    marginBottomMm,
    marginLeftMm,
    marginRightMm,
    hasFooterPageNumber,
    pageNumberDuplex,
    pageNumberFont,
    pageNumberSizePt,
    pageNumberDuplicate,
    pageNumberCount,
  }
}

function readComments(handle: DocxHandle, pEls: XmlElement[]): DocxCommentRecord[] {
  if (!handle.commentsXml?.documentElement) return []
  const commentParaMap = new Map<string, number>()
  pEls.forEach((pEl, idx) => {
    const scan = (node: XmlNode): void => {
      if (!isElement(node)) return
      const name = localNameOf(node)
      if (name === 'commentRangeStart' || name === 'commentReference') {
        const id = getWAttr(node, 'id')
        if (id && !commentParaMap.has(id)) commentParaMap.set(id, idx)
      }
      for (let c = node.firstChild; c != null; c = c.nextSibling) scan(c)
    }
    scan(pEl)
  })

  const list: DocxCommentRecord[] = []
  for (const cEl of directChildren(handle.commentsXml.documentElement, 'comment')) {
    const id = getWAttr(cEl, 'id') ?? ''
    const author = getWAttr(cEl, 'author') ?? '未知作者'
    const date = getWAttr(cEl, 'date')
    const text = directChildren(cEl, 'p')
      .map(extractParagraphText)
      .join('\n')
      .trim()
    list.push({
      id,
      author,
      date,
      text,
      paragraphIndex: commentParaMap.get(id),
    })
  }
  return list
}

function paragraphHasTrackedChanges(pEl: XmlElement): boolean {
  for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
    if (!isElement(child)) continue
    const name = localNameOf(child)
    if (name === 'ins' || name === 'del') return true
  }
  return false
}

function paragraphCommentIds(pEl: XmlElement): string[] {
  const ids = new Set<string>()
  const scan = (node: XmlNode): void => {
    if (!isElement(node)) return
    const name = localNameOf(node)
    if (name === 'commentRangeStart' || name === 'commentReference') {
      const id = getWAttr(node, 'id')
      if (id) ids.add(id)
    }
    for (let c = node.firstChild; c != null; c = c.nextSibling) scan(c)
  }
  scan(pEl)
  return [...ids]
}

export async function inspectDocxHandle(
  handle: DocxHandle,
  filePath: string,
  template: FormatTemplate,
): Promise<InspectResult> {
  const page = await readPageSetup(handle)
  const pEls = getBodyParagraphs(handle.documentXml)
  const rawTexts = pEls.map(extractParagraphText)
  const roles = classifyParagraphs(rawTexts, template)
  const comments = readComments(handle, pEls)

  const paragraphs: ParsedParagraph[] = pEls.map((pEl, index) => {
    const fmt = readParagraphFormatting(pEl, handle)
    const rev = extractParagraphRevision(pEl)
    return {
      index,
      text: rawTexts[index] ?? '',
      originalText: rev.originalText,
      revisedText: rev.revisedText,
      segments: rev.segments,
      role: roles[index] ?? 'body',
      align: fmt.align,
      zhFont: fmt.zhFont,
      enFont: fmt.enFont,
      fontSizePt: fmt.fontSizePt,
      bold: fmt.bold,
      lineRule: fmt.lineRule,
      linePt: fmt.linePt,
      lineMultiple: fmt.lineMultiple,
      firstLineChars: fmt.firstLineChars,
      firstLinePt: fmt.firstLinePt,
      hasTrackedChanges: paragraphHasTrackedChanges(pEl),
      commentIds: paragraphCommentIds(pEl),
    }
  })

  return inspectDocumentSnapshot({ filePath, page, paragraphs, comments }, template)
}

export async function inspectDocxBuffer(
  buffer: Uint8Array | ArrayBuffer,
  filePath: string,
  template?: FormatTemplate,
): Promise<InspectResult> {
  const handle = await loadDocx(buffer)
  return inspectDocxHandle(handle, filePath, template ?? findBuiltinTemplate('gbt9704'))
}

/**
 * Extract a reusable custom FormatTemplate from an existing reference .docx file.
 */
export async function extractTemplateFromDocx(
  buffer: Uint8Array | ArrayBuffer,
  templateName: string,
): Promise<FormatTemplate> {
  const base = cloneTemplate(findBuiltinTemplate('gbt9704'))
  const handle = await loadDocx(buffer)
  const inspect = await inspectDocxHandle(handle, 'reference.docx', base)

  base.id = `custom-${Date.now()}`
  base.name = templateName.trim() || '从文档提取的自定义模板'
  base.badge = '文档提取'
  base.description = '从参考文档自动提取的版心、正文与标题规范。'
  base.builtin = false
  base.category = 'custom'

  if (inspect.page.marginTopMm !== undefined) base.page.marginTopMm = inspect.page.marginTopMm
  if (inspect.page.marginBottomMm !== undefined) base.page.marginBottomMm = inspect.page.marginBottomMm
  if (inspect.page.marginLeftMm !== undefined) base.page.marginLeftMm = inspect.page.marginLeftMm
  if (inspect.page.marginRightMm !== undefined) base.page.marginRightMm = inspect.page.marginRightMm

  const bodyParas = inspect.paragraphs.filter(p => p.role === 'body' && p.text.trim().length > 10)
  if (bodyParas.length > 0) {
    const sample = bodyParas[0]!
    if (sample.zhFont) base.body.zhFont = sample.zhFont
    if (sample.enFont) base.body.enFont = sample.enFont
    if (sample.fontSizePt) base.body.fontSizePt = sample.fontSizePt
    if (sample.lineRule === 'exact' && sample.linePt) {
      base.body.lineRule = 'exact'
      base.body.lineValue = sample.linePt
    } else if (sample.lineMultiple) {
      base.body.lineRule = 'multiple'
      base.body.lineValue = sample.lineMultiple
    }
    if (sample.firstLineChars !== undefined) base.body.firstLineChars = sample.firstLineChars
    if (sample.align === 'both' || sample.align === 'left') base.body.align = sample.align
  }

  const titlePara = inspect.paragraphs.find(p => p.role === 'title')
  const titleRule = base.headings.find(h => h.level === 0)
  if (titlePara && titleRule) {
    if (titlePara.zhFont) titleRule.zhFont = titlePara.zhFont
    if (titlePara.fontSizePt) titleRule.fontSizePt = titlePara.fontSizePt
    if (titlePara.bold !== undefined) titleRule.bold = titlePara.bold
  }

  return base
}
