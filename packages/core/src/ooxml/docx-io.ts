import JSZip from 'jszip'
import { DOMParser, XMLSerializer } from '@xmldom/xmldom'
import type {
  Document as XmlDocument,
  Element as XmlElement,
  Node as XmlNode,
} from '@xmldom/xmldom'

export type { XmlDocument, XmlElement, XmlNode }

export const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
export const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
export const PKG_RELS_NS = 'http://schemas.openxmlformats.org/package/2006/relationships'
export const CONTENT_TYPES_NS = 'http://schemas.openxmlformats.org/package/2006/content-types'
export const XML_NS = 'http://www.w3.org/XML/1998/namespace'

export const COMMENTS_REL_TYPE =
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments'
export const COMMENTS_CONTENT_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml'
export const FOOTER_REL_TYPE =
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer'
export const FOOTER_CONTENT_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml'

export function mmToTwips(mm: number): number {
  return Math.round((mm / 25.4) * 1440)
}

export function twipsToMm(twips: number): number {
  return Math.round(((twips / 1440) * 25.4) * 10) / 10
}

export function ptToHalfPoints(pt: number): number {
  return Math.round(pt * 2)
}

export function halfPointsToPt(hp: number): number {
  return Math.round((hp / 2) * 10) / 10
}

export function ptToTwips(pt: number): number {
  return Math.round(pt * 20)
}

export function twipsToPt(twips: number): number {
  return Math.round((twips / 20) * 10) / 10
}

export interface StyleDefaults {
  zhFont?: string
  enFont?: string
  fontSizePt?: number
  bold?: boolean
  lineRule?: string
  linePt?: number
  lineMultiple?: number
  firstLineChars?: number
  firstLinePt?: number
  align?: string
}

export interface DocxHandle {
  zip: JSZip
  documentXml: XmlDocument
  stylesXml?: XmlDocument
  commentsXml?: XmlDocument
  contentTypesXml: XmlDocument
  documentRelsXml: XmlDocument
  defaultStyle: StyleDefaults
  stylesById: Map<string, StyleDefaults>
}

const xmlParser = new DOMParser()
const xmlSerializer = new XMLSerializer()

export function parseXml(xml: string): XmlDocument {
  return xmlParser.parseFromString(xml, 'application/xml')
}

export function serializeXml(doc: XmlDocument): string {
  const out = xmlSerializer.serializeToString(doc)
  return out.startsWith('<?xml') ? out : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${out}`
}

export function isElement(node: XmlNode | null | undefined): node is XmlElement {
  return node != null && node.nodeType === 1
}

export function localNameOf(el: XmlElement): string {
  return el.localName || el.tagName.split(':').pop() || el.tagName
}

export function directChildren(parent: XmlElement, localName?: string): XmlElement[] {
  const result: XmlElement[] = []
  for (let child = parent.firstChild; child != null; child = child.nextSibling) {
    if (!isElement(child)) continue
    if (localName === undefined || localNameOf(child) === localName) {
      result.push(child)
    }
  }
  return result
}

export function firstDirectChild(parent: XmlElement, localName: string): XmlElement | undefined {
  for (let child = parent.firstChild; child != null; child = child.nextSibling) {
    if (isElement(child) && localNameOf(child) === localName) return child
  }
  return undefined
}

export function getWAttr(el: XmlElement | undefined, name: string): string | undefined {
  if (!el) return undefined
  const v = el.getAttributeNS(W_NS, name) || el.getAttribute(`w:${name}`) || el.getAttribute(name)
  return v !== null && v !== '' ? v : undefined
}

export function setWAttr(el: XmlElement, name: string, value: string): void {
  el.setAttribute(`w:${name}`, value)
}

export function removeWAttr(el: XmlElement, name: string): void {
  el.removeAttribute(`w:${name}`)
  try {
    el.removeAttributeNS(W_NS, name)
  } catch {
    // ignore
  }
}

export function createWElement(doc: XmlDocument, localName: string): XmlElement {
  return doc.createElementNS(W_NS, `w:${localName}`)
}

/**
 * Insert or retrieve a direct child inside parent while respecting OOXML schema element order.
 */
export function ensureOrderedWChild(
  doc: XmlDocument,
  parent: XmlElement,
  localName: string,
  order: readonly string[],
): XmlElement {
  const existing = firstDirectChild(parent, localName)
  if (existing) return existing
  const created = createWElement(doc, localName)
  const targetIdx = order.indexOf(localName)
  if (targetIdx >= 0) {
    for (let child = parent.firstChild; child != null; child = child.nextSibling) {
      if (!isElement(child)) continue
      const childIdx = order.indexOf(localNameOf(child))
      if (childIdx > targetIdx) {
        parent.insertBefore(created, child)
        return created
      }
    }
  }
  parent.appendChild(created)
  return created
}

export const PPR_ORDER = [
  'pStyle',
  'keepNext',
  'keepLines',
  'pageBreakBefore',
  'widowControl',
  'numPr',
  'suppressLineNumbers',
  'pBdr',
  'shd',
  'tabs',
  'suppressAutoHyphens',
  'kinsoku',
  'wordWrap',
  'overflowPunct',
  'topLinePunct',
  'autoSpaceDE',
  'autoSpaceDN',
  'bidi',
  'adjustRightInd',
  'snapToGrid',
  'spacing',
  'ind',
  'contextualSpacing',
  'mirrorIndents',
  'suppressOverlap',
  'jc',
  'textDirection',
  'textAlignment',
  'outlineLvl',
  'rPr',
  'sectPr',
  'pPrChange',
] as const

export const RPR_ORDER = [
  'rStyle',
  'rFonts',
  'b',
  'bCs',
  'i',
  'iCs',
  'caps',
  'smallCaps',
  'strike',
  'dstrike',
  'outline',
  'shadow',
  'emboss',
  'imprint',
  'noProof',
  'snapToGrid',
  'vanish',
  'webHidden',
  'color',
  'spacing',
  'w',
  'kern',
  'position',
  'sz',
  'szCs',
  'highlight',
  'u',
  'effect',
  'bdr',
  'shd',
  'fitText',
  'vertAlign',
  'rtl',
  'cs',
  'em',
  'lang',
  'eastAsianLayout',
  'specVanish',
  'rPrChange',
] as const

export const SECTPR_ORDER = [
  'headerReference',
  'footerReference',
  'footnotePr',
  'endnotePr',
  'type',
  'pgSz',
  'pgMar',
  'paperSrc',
  'pgBorders',
  'lnNumType',
  'pgNumType',
  'cols',
  'formProt',
  'vAlign',
  'noEndnote',
  'titlePg',
  'textDirection',
  'bidi',
  'rtlGutter',
  'docGrid',
  'printerSettings',
  'sectPrChange',
] as const

function parseRPr(rPr: XmlElement | undefined): Partial<StyleDefaults> {
  if (!rPr) return {}
  const out: Partial<StyleDefaults> = {}
  const rFonts = firstDirectChild(rPr, 'rFonts')
  if (rFonts) {
    const eastAsia = getWAttr(rFonts, 'eastAsia')
    const ascii = getWAttr(rFonts, 'ascii') ?? getWAttr(rFonts, 'hAnsi')
    if (eastAsia) out.zhFont = eastAsia
    if (ascii) out.enFont = ascii
  }
  const sz = firstDirectChild(rPr, 'sz')
  if (sz) {
    const val = Number(getWAttr(sz, 'val'))
    if (Number.isFinite(val) && val > 0) out.fontSizePt = halfPointsToPt(val)
  }
  const b = firstDirectChild(rPr, 'b')
  if (b) {
    const val = getWAttr(b, 'val')
    out.bold = val !== '0' && val !== 'false'
  }
  return out
}

function parsePPr(pPr: XmlElement | undefined): Partial<StyleDefaults> {
  if (!pPr) return {}
  const out: Partial<StyleDefaults> = {}
  const jc = firstDirectChild(pPr, 'jc')
  if (jc) {
    const val = getWAttr(jc, 'val')
    if (val) out.align = val
  }
  const spacing = firstDirectChild(pPr, 'spacing')
  if (spacing) {
    const lineRule = getWAttr(spacing, 'lineRule')
    const lineRaw = Number(getWAttr(spacing, 'line'))
    if (lineRule) out.lineRule = lineRule
    if (Number.isFinite(lineRaw) && lineRaw > 0) {
      if (lineRule === 'exact' || lineRule === 'atLeast') {
        out.linePt = twipsToPt(lineRaw)
      } else {
        out.lineMultiple = Math.round((lineRaw / 240) * 100) / 100
      }
    }
  }
  const ind = firstDirectChild(pPr, 'ind')
  if (ind) {
    const flChars = Number(getWAttr(ind, 'firstLineChars'))
    if (Number.isFinite(flChars)) {
      out.firstLineChars = Math.round((flChars / 100) * 10) / 10
    }
    const fl = Number(getWAttr(ind, 'firstLine'))
    if (Number.isFinite(fl)) {
      out.firstLinePt = twipsToPt(fl)
    }
  }
  return { ...out, ...parseRPr(firstDirectChild(pPr, 'rPr')) }
}

function parseStyles(stylesDoc: XmlDocument | undefined): {
  defaultStyle: StyleDefaults
  stylesById: Map<string, StyleDefaults>
} {
  const defaultStyle: StyleDefaults = {}
  const stylesById = new Map<string, StyleDefaults>()
  if (!stylesDoc?.documentElement) return { defaultStyle, stylesById }

  const docDefaults = firstDirectChild(stylesDoc.documentElement, 'docDefaults')
  if (docDefaults) {
    const rPrDefault = firstDirectChild(docDefaults, 'rPrDefault')
    const pPrDefault = firstDirectChild(docDefaults, 'pPrDefault')
    Object.assign(
      defaultStyle,
      parsePPr(pPrDefault ? firstDirectChild(pPrDefault, 'pPr') : undefined),
      parseRPr(rPrDefault ? firstDirectChild(rPrDefault, 'rPr') : undefined),
    )
  }

  for (const styleEl of directChildren(stylesDoc.documentElement, 'style')) {
    const id = getWAttr(styleEl, 'styleId')
    if (!id) continue
    const parsed: StyleDefaults = {
      ...parsePPr(firstDirectChild(styleEl, 'pPr')),
      ...parseRPr(firstDirectChild(styleEl, 'rPr')),
    }
    stylesById.set(id, parsed)
    if (getWAttr(styleEl, 'type') === 'paragraph' && getWAttr(styleEl, 'default') === '1') {
      Object.assign(defaultStyle, parsed)
    }
  }
  return { defaultStyle, stylesById }
}

export async function loadDocx(data: Uint8Array | ArrayBuffer): Promise<DocxHandle> {
  const zip = await JSZip.loadAsync(data)
  const docEntry = zip.file('word/document.xml')
  if (!docEntry) {
    throw new Error('无效的 .docx 文件：缺少 word/document.xml')
  }
  const documentXml = parseXml(await docEntry.async('string'))
  const stylesEntry = zip.file('word/styles.xml')
  const stylesXml = stylesEntry ? parseXml(await stylesEntry.async('string')) : undefined
  const commentsEntry = zip.file('word/comments.xml')
  const commentsXml = commentsEntry ? parseXml(await commentsEntry.async('string')) : undefined

  const ctEntry = zip.file('[Content_Types].xml')
  const contentTypesXml = ctEntry
    ? parseXml(await ctEntry.async('string'))
    : parseXml(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="${CONTENT_TYPES_NS}">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
    )

  const relsEntry = zip.file('word/_rels/document.xml.rels')
  const documentRelsXml = relsEntry
    ? parseXml(await relsEntry.async('string'))
    : parseXml(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${PKG_RELS_NS}"/>`,
    )

  const { defaultStyle, stylesById } = parseStyles(stylesXml)
  return {
    zip,
    documentXml,
    stylesXml,
    commentsXml,
    contentTypesXml,
    documentRelsXml,
    defaultStyle,
    stylesById,
  }
}

export async function saveDocx(handle: DocxHandle): Promise<Uint8Array> {
  handle.zip.file('word/document.xml', serializeXml(handle.documentXml))
  if (handle.stylesXml) {
    handle.zip.file('word/styles.xml', serializeXml(handle.stylesXml))
  }
  if (handle.commentsXml) {
    handle.zip.file('word/comments.xml', serializeXml(handle.commentsXml))
  }
  handle.zip.file('[Content_Types].xml', serializeXml(handle.contentTypesXml))
  handle.zip.file('word/_rels/document.xml.rels', serializeXml(handle.documentRelsXml))
  return handle.zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}

export function getBodyElement(doc: XmlDocument): XmlElement {
  const root = doc.documentElement
  if (!root) throw new Error('document.xml 缺少根节点')
  const body = firstDirectChild(root, 'body')
  if (!body) throw new Error('document.xml 缺少 w:body 节点')
  return body
}

export function getBodyParagraphs(doc: XmlDocument): XmlElement[] {
  return directChildren(getBodyElement(doc), 'p')
}

export interface ExtractedParagraphRevision {
  originalText: string
  revisedText: string
  segments: Array<{
    kind: 'normal' | 'del' | 'ins'
    text: string
    author?: string
    date?: string
  }>
}

/**
 * Extract ordered Track Changes segments (<w:del>, <w:ins>, and normal runs)
 * so the UI can render Word-style inline revision marks and side-by-side comparison.
 */
export function extractParagraphRevision(pEl: XmlElement): ExtractedParagraphRevision {
  const segments: ExtractedParagraphRevision['segments'] = []

  const pushSeg = (kind: 'normal' | 'del' | 'ins', text: string, author?: string, date?: string): void => {
    if (!text) return
    const prev = segments[segments.length - 1]
    if (prev && prev.kind === kind && prev.author === author && prev.date === date) {
      prev.text += text
      return
    }
    segments.push({
      kind,
      text,
      ...(author ? { author } : {}),
      ...(date ? { date } : {}),
    })
  }

  const walk = (node: XmlNode, kind: 'normal' | 'del' | 'ins', author?: string, date?: string): void => {
    if (!isElement(node)) return
    const name = localNameOf(node)
    if (name === 'pPr' || name === 'rPr' || name === 'instrText') return
    if (name === 'del') {
      const a = getWAttr(node, 'author')
      const d = getWAttr(node, 'date')
      for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c, 'del', a, d)
      return
    }
    if (name === 'ins') {
      const a = getWAttr(node, 'author')
      const d = getWAttr(node, 'date')
      for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c, 'ins', a, d)
      return
    }
    if (name === 't' || name === 'delText') {
      pushSeg(kind, node.textContent ?? '', author, date)
      return
    }
    if (name === 'tab') {
      pushSeg(kind, '\t', author, date)
      return
    }
    if (name === 'br' || name === 'cr') {
      pushSeg(kind, '\n', author, date)
      return
    }
    for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c, kind, author, date)
  }

  for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
    walk(child, 'normal')
  }

  let originalText = ''
  let revisedText = ''
  for (const seg of segments) {
    if (seg.kind === 'normal') {
      originalText += seg.text
      revisedText += seg.text
    } else if (seg.kind === 'del') {
      originalText += seg.text
    } else if (seg.kind === 'ins') {
      revisedText += seg.text
    }
  }

  return { originalText, revisedText, segments }
}

/**
 * Extract visible text of a paragraph (ignores deleted text inside w:del).
 */
export function extractParagraphText(pEl: XmlElement): string {
  return extractParagraphRevision(pEl).revisedText
}

/**
 * Read effective formatting for a paragraph (combining docDefaults, paragraph style, pPr, and dominant run rPr).
 */
export function readParagraphFormatting(pEl: XmlElement, handle: DocxHandle): StyleDefaults {
  const pPr = firstDirectChild(pEl, 'pPr')
  const pStyleEl = pPr ? firstDirectChild(pPr, 'pStyle') : undefined
  const styleId = getWAttr(pStyleEl, 'val')
  const styleProps = styleId ? handle.stylesById.get(styleId) : undefined
  const ownPPr = parsePPr(pPr)

  // Inspect runs directly under paragraph or inside w:ins to find dominant run formatting
  let runProps: Partial<StyleDefaults> = {}
  const runs: XmlElement[] = []
  for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
    if (!isElement(child)) continue
    const name = localNameOf(child)
    if (name === 'r') runs.push(child)
    else if (name === 'ins') {
      for (const r of directChildren(child, 'r')) runs.push(r)
    }
  }
  for (const r of runs) {
    const rText = directChildren(r, 't').map(t => t.textContent ?? '').join('')
    if (rText.trim() === '') continue
    runProps = parseRPr(firstDirectChild(r, 'rPr'))
    if (runProps.zhFont || runProps.fontSizePt) break
  }

  return {
    ...handle.defaultStyle,
    ...styleProps,
    ...ownPPr,
    ...runProps,
  }
}

export function ensureContentTypeOverride(
  contentTypesXml: XmlDocument,
  partName: string,
  contentType: string,
): void {
  const root = contentTypesXml.documentElement
  if (!root) return
  for (const el of directChildren(root, 'Override')) {
    if (el.getAttribute('PartName') === partName) return
  }
  const ov = contentTypesXml.createElementNS(CONTENT_TYPES_NS, 'Override')
  ov.setAttribute('PartName', partName)
  ov.setAttribute('ContentType', contentType)
  root.appendChild(ov)
}

export function ensureDocumentRel(
  relsXml: XmlDocument,
  type: string,
  target: string,
): string {
  const root = relsXml.documentElement
  if (!root) throw new Error('document.xml.rels 缺少根节点')
  let maxNum = 0
  for (const rel of directChildren(root, 'Relationship')) {
    if (rel.getAttribute('Type') === type && rel.getAttribute('Target') === target) {
      const existingId = rel.getAttribute('Id')
      if (existingId) return existingId
    }
    const id = rel.getAttribute('Id') ?? ''
    const m = /^rId(\d+)$/.exec(id)
    if (m) maxNum = Math.max(maxNum, Number(m[1]))
  }
  const newId = `rId${maxNum + 1}`
  const rel = relsXml.createElementNS(PKG_RELS_NS, 'Relationship')
  rel.setAttribute('Id', newId)
  rel.setAttribute('Type', type)
  rel.setAttribute('Target', target)
  root.appendChild(rel)
  return newId
}

export function hasNonTextMediaInRun(rEl: XmlElement): boolean {
  for (let child = rEl.firstChild; child != null; child = child.nextSibling) {
    if (!isElement(child)) continue
    const name = localNameOf(child)
    if (name === 'drawing' || name === 'pict' || name === 'object' || name === 'fldChar' || name === 'instrText') {
      return true
    }
  }
  return false
}
