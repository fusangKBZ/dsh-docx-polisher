import { XMLSerializer } from '@xmldom/xmldom'
import { diffChars } from 'diff'
import {
  COMMENTS_CONTENT_TYPE,
  COMMENTS_REL_TYPE,
  createWElement,
  directChildren,
  ensureContentTypeOverride,
  ensureDocumentRel,
  firstDirectChild,
  getBodyElement,
  getWAttr,
  hasNonTextMediaInRun,
  isElement,
  loadDocx,
  localNameOf,
  parseXml,
  saveDocx,
  setWAttr,
  W_NS,
  XML_NS,
  type DocxHandle,
  type XmlDocument,
  type XmlElement,
  type XmlNode,
} from './docx-io.ts'

export interface TrackChangeOptions {
  author: string
  dateIso?: string
  comment?: string
}

function nextRevisionId(doc: XmlDocument): number {
  let maxId = 0
  const walk = (node: XmlNode): void => {
    if (!isElement(node)) return
    const name = localNameOf(node)
    if (name === 'ins' || name === 'del' || name === 'commentRangeStart' || name === 'commentRangeEnd') {
      const id = Number(getWAttr(node, 'id'))
      if (Number.isFinite(id)) maxId = Math.max(maxId, id)
    }
    for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c)
  }
  if (doc.documentElement) walk(doc.documentElement)
  return maxId + 1
}

function ensureCommentsXml(handle: DocxHandle): XmlDocument {
  if (!handle.commentsXml) {
    handle.commentsXml = parseXml(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:comments xmlns:w="${W_NS}"/>`,
    )
  }
  ensureContentTypeOverride(handle.contentTypesXml, '/word/comments.xml', COMMENTS_CONTENT_TYPE)
  ensureDocumentRel(handle.documentRelsXml, COMMENTS_REL_TYPE, 'comments.xml')
  return handle.commentsXml
}

function nextCommentId(commentsXml: XmlDocument): number {
  let maxId = -1
  if (commentsXml.documentElement) {
    for (const cEl of directChildren(commentsXml.documentElement, 'comment')) {
      const id = Number(getWAttr(cEl, 'id'))
      if (Number.isFinite(id)) maxId = Math.max(maxId, id)
    }
  }
  return maxId + 1
}

const rPrSerializer = new XMLSerializer()

interface RunStyleInfo {
  rPr: XmlElement | undefined
  key: string
}

const EMPTY_RUN_STYLE: RunStyleInfo = { rPr: undefined, key: '' }

function getRunStyle(rEl: XmlElement): RunStyleInfo {
  const rPr = firstDirectChild(rEl, 'rPr')
  if (!rPr) return EMPTY_RUN_STYLE
  const cloned = rPr.cloneNode(true) as XmlElement
  return { rPr: cloned, key: rPrSerializer.serializeToString(cloned) }
}

/**
 * Extract visible text of a paragraph alongside per-character original <w:rPr>
 * so edits/comments preserve run-level formatting (e.g., bold lead-in phrases
 * followed by normal body text).
 */
function extractStyledVisibleText(pEl: XmlElement): { text: string; styles: RunStyleInfo[] } {
  let text = ''
  const styles: RunStyleInfo[] = []

  const appendChars = (chunk: string, style: RunStyleInfo): void => {
    if (!chunk) return
    text += chunk
    for (let i = 0; i < chunk.length; i++) {
      styles.push(style)
    }
  }

  const walk = (node: XmlNode, currentStyle: RunStyleInfo): void => {
    if (!isElement(node)) return
    const name = localNameOf(node)
    if (name === 'pPr' || name === 'rPr' || name === 'del' || name === 'instrText') return
    if (name === 'r') {
      if (firstDirectChild(node, 'commentReference') || hasNonTextMediaInRun(node)) return
      const style = getRunStyle(node)
      for (let c = node.firstChild; c != null; c = c.nextSibling) {
        walk(c, style)
      }
      return
    }
    if (name === 't') {
      appendChars(node.textContent ?? '', currentStyle)
      return
    }
    if (name === 'tab') {
      appendChars('\t', currentStyle)
      return
    }
    if (name === 'br' || name === 'cr') {
      appendChars('\n', currentStyle)
      return
    }
    for (let c = node.firstChild; c != null; c = c.nextSibling) {
      walk(c, currentStyle)
    }
  }

  for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
    walk(child, EMPTY_RUN_STYLE)
  }

  return { text, styles }
}

function dominantRunStyle(styles: readonly RunStyleInfo[]): RunStyleInfo | undefined {
  if (styles.length === 0) return undefined
  const counts = new Map<string, { style: RunStyleInfo; count: number }>()
  let best: { style: RunStyleInfo; count: number } | undefined
  for (const s of styles) {
    const entry = counts.get(s.key)
    const next = entry ? { style: entry.style, count: entry.count + 1 } : { style: s, count: 1 }
    counts.set(s.key, next)
    if (!best || next.count > best.count) {
      best = next
    }
  }
  return best?.style
}

function createTextNodeRun(
  doc: XmlDocument,
  text: string,
  templateRPr: XmlElement | undefined,
  deleted = false,
): XmlElement {
  const r = createWElement(doc, 'r')
  if (templateRPr) {
    r.appendChild(templateRPr.cloneNode(true))
  }
  const tag = deleted ? 'delText' : 't'
  const tokens = text.split(/(\t|\n)/)
  for (const tok of tokens) {
    if (!tok) continue
    if (tok === '\t') {
      r.appendChild(createWElement(doc, 'tab'))
    } else if (tok === '\n') {
      r.appendChild(createWElement(doc, 'br'))
    } else {
      const t = createWElement(doc, tag)
      if (/^\s|\s$|\s{2,}/.test(tok)) {
        t.setAttributeNS(XML_NS, 'xml:space', 'preserve')
      }
      t.textContent = tok
      r.appendChild(t)
    }
  }
  return r
}

function createStyledRuns(
  doc: XmlDocument,
  text: string,
  styles: readonly RunStyleInfo[],
  deleted = false,
): XmlElement[] {
  if (!text) return []
  const runs: XmlElement[] = []
  let groupStart = 0
  let groupStyle = styles[0]

  for (let i = 1; i <= text.length; i++) {
    const curStyle = i < text.length ? styles[i] : undefined
    const sameGroup =
      i < text.length &&
      (curStyle?.key ?? '') === (groupStyle?.key ?? '')
    if (!sameGroup) {
      const chunk = text.slice(groupStart, i)
      if (chunk) {
        runs.push(createTextNodeRun(doc, chunk, groupStyle?.rPr, deleted))
      }
      groupStart = i
      groupStyle = curStyle
    }
  }
  return runs
}

/**
 * Append a comment entry to word/comments.xml and return its numeric id.
 */
export function registerCommentEntry(
  handle: DocxHandle,
  commentText: string,
  author: string,
  dateIso: string,
): number {
  const commentsDoc = ensureCommentsXml(handle)
  const id = nextCommentId(commentsDoc)
  const commentEl = createWElement(commentsDoc, 'comment')
  setWAttr(commentEl, 'id', String(id))
  setWAttr(commentEl, 'author', author)
  setWAttr(commentEl, 'date', dateIso)
  setWAttr(commentEl, 'initials', author.slice(0, 2))

  const p = createWElement(commentsDoc, 'p')
  const r = createWElement(commentsDoc, 'r')
  const t = createWElement(commentsDoc, 't')
  t.setAttributeNS(XML_NS, 'xml:space', 'preserve')
  t.textContent = commentText
  r.appendChild(t)
  p.appendChild(r)
  commentEl.appendChild(p)
  commentsDoc.documentElement!.appendChild(commentEl)
  return id
}

function appendCommentAnchorsToParagraph(
  doc: XmlDocument,
  pEl: XmlElement,
  commentId: number,
  startRef?: XmlNode | null,
  endAfterRef?: XmlNode | null,
): void {
  const rangeStart = createWElement(doc, 'commentRangeStart')
  setWAttr(rangeStart, 'id', String(commentId))
  const rangeEnd = createWElement(doc, 'commentRangeEnd')
  setWAttr(rangeEnd, 'id', String(commentId))
  const refRun = createWElement(doc, 'r')
  const refEl = createWElement(doc, 'commentReference')
  setWAttr(refEl, 'id', String(commentId))
  refRun.appendChild(refEl)

  if (startRef && endAfterRef) {
    pEl.insertBefore(rangeStart, startRef)
    const after = endAfterRef.nextSibling
    pEl.insertBefore(rangeEnd, after)
    pEl.insertBefore(refRun, after)
    return
  }

  // Anchor around all content after w:pPr
  const pPr = firstDirectChild(pEl, 'pPr')
  const firstContent = pPr ? pPr.nextSibling : pEl.firstChild
  if (firstContent) {
    pEl.insertBefore(rangeStart, firstContent)
  } else {
    pEl.appendChild(rangeStart)
  }
  pEl.appendChild(rangeEnd)
  pEl.appendChild(refRun)
}

/**
 * Add a comment to an entire paragraph (or a specific substring span inside it) without altering text.
 */
export function addParagraphComment(
  handle: DocxHandle,
  pEl: XmlElement,
  commentText: string,
  options: { author: string; dateIso?: string; targetSpan?: string },
): number {
  const dateIso = options.dateIso ?? new Date().toISOString()
  const commentId = registerCommentEntry(handle, commentText, options.author, dateIso)
  const doc = handle.documentXml

  // If targeting a specific substring and paragraph has no embedded drawings/fields or existing revisions, split cleanly to wrap exact span
  if (options.targetSpan && options.targetSpan.trim() !== '') {
    const { text: fullText, styles } = extractStyledVisibleText(pEl)
    const spanIdx = fullText.indexOf(options.targetSpan)
    const hasMedia = directChildren(pEl, 'r').some(hasNonTextMediaInRun)
    const hasRevisions =
      firstDirectChild(pEl, 'ins') !== undefined || firstDirectChild(pEl, 'del') !== undefined
    if (spanIdx >= 0 && !hasMedia && !hasRevisions) {
      const spanEnd = spanIdx + options.targetSpan.length
      const before = fullText.slice(0, spanIdx)
      const matched = fullText.slice(spanIdx, spanEnd)
      const after = fullText.slice(spanEnd)

      // Clear text runs while keeping pPr and existing comment markers
      const toRemove: XmlNode[] = []
      for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
        if (!isElement(child)) continue
        const name = localNameOf(child)
        if (name === 'r') {
          // Keep existing commentReference runs
          if (firstDirectChild(child, 'commentReference')) continue
          toRemove.push(child)
        }
      }
      for (const n of toRemove) pEl.removeChild(n)

      if (before) {
        for (const r of createStyledRuns(doc, before, styles.slice(0, spanIdx), false)) {
          pEl.appendChild(r)
        }
      }
      const matchedRuns = createStyledRuns(doc, matched, styles.slice(spanIdx, spanEnd), false)
      for (const r of matchedRuns) {
        pEl.appendChild(r)
      }
      if (after) {
        for (const r of createStyledRuns(doc, after, styles.slice(spanEnd), false)) {
          pEl.appendChild(r)
        }
      }

      const firstMatched = matchedRuns[0]
      const lastMatched = matchedRuns[matchedRuns.length - 1]
      appendCommentAnchorsToParagraph(doc, pEl, commentId, firstMatched, lastMatched)
      return commentId
    }
  }

  appendCommentAnchorsToParagraph(doc, pEl, commentId)
  return commentId
}

/**
 * Apply text replacement to a paragraph either as OOXML Track Changes (<w:del>/<w:ins>) or clean replacement.
 * Supports targeting either the whole paragraph or a substring `targetSpan`.
 * Preserves per-run formatting (<w:rPr>, e.g., bold lead-in phrases followed by normal body text).
 */
export function applyParagraphTextEdit(
  handle: DocxHandle,
  pEl: XmlElement,
  params: {
    targetSpan?: string
    newText: string
    mode: 'track-changes' | 'clean'
    author: string
    dateIso?: string
    comment?: string
  },
): { changed: boolean; commentId?: number } {
  const { text: fullText, styles } = extractStyledVisibleText(pEl)
  const dateIso = params.dateIso ?? new Date().toISOString()

  let spanStart = 0
  let spanEnd = fullText.length
  let prefix = ''
  let oldTarget = fullText
  let suffix = ''

  if (params.targetSpan && params.targetSpan.trim() !== '') {
    const idx = fullText.indexOf(params.targetSpan)
    if (idx < 0) {
      return { changed: false }
    }
    spanStart = idx
    spanEnd = idx + params.targetSpan.length
    prefix = fullText.slice(0, spanStart)
    oldTarget = fullText.slice(spanStart, spanEnd)
    suffix = fullText.slice(spanEnd)
  }

  if (oldTarget === params.newText) {
    if (params.comment) {
      const commentId = addParagraphComment(handle, pEl, params.comment, {
        author: params.author,
        dateIso,
        targetSpan: params.targetSpan,
      })
      return { changed: false, commentId }
    }
    return { changed: false }
  }

  const doc = handle.documentXml
  const prefixStyles = styles.slice(0, spanStart)
  const targetStyles = styles.slice(spanStart, spanEnd)
  const suffixStyles = styles.slice(spanEnd)

  // Preserve w:pPr, non-text runs (drawings/fields), and existing commentReference runs
  const preservedMedia: XmlElement[] = []
  const toRemove: XmlNode[] = []
  for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
    if (!isElement(child)) continue
    const name = localNameOf(child)
    if (name === 'pPr' || name === 'commentRangeStart' || name === 'commentRangeEnd') continue
    if (name === 'r' && firstDirectChild(child, 'commentReference')) continue
    if (name === 'r' && hasNonTextMediaInRun(child)) {
      preservedMedia.push(child)
      continue
    }
    if (name === 'r' || name === 'ins' || name === 'del') {
      toRemove.push(child)
    }
  }
  for (const n of toRemove) pEl.removeChild(n)

  const insertedNodes: XmlElement[] = []
  const appendContent = (el: XmlElement): void => {
    pEl.appendChild(el)
    insertedNodes.push(el)
  }

  if (prefix) {
    for (const r of createStyledRuns(doc, prefix, prefixStyles, false)) {
      pEl.appendChild(r)
    }
  }

  let revId = nextRevisionId(doc)
  const parts = diffChars(oldTarget, params.newText)
  let oldPos = 0
  let lastRemovedStyle: RunStyleInfo | undefined

  for (const part of parts) {
    if (!part.value) continue
    if (part.removed) {
      const partStyles = targetStyles.slice(oldPos, oldPos + part.value.length)
      oldPos += part.value.length
      if (part.value.trim() !== '') {
        lastRemovedStyle = dominantRunStyle(partStyles)
      }
      if (params.mode === 'track-changes') {
        const del = createWElement(doc, 'del')
        setWAttr(del, 'id', String(revId++))
        setWAttr(del, 'author', params.author)
        setWAttr(del, 'date', dateIso)
        for (const r of createStyledRuns(doc, part.value, partStyles, true)) {
          del.appendChild(r)
        }
        appendContent(del)
      }
    } else if (part.added) {
      const insStyle =
        lastRemovedStyle ??
        targetStyles[oldPos] ??
        (oldPos > 0 ? targetStyles[oldPos - 1] : undefined) ??
        styles[spanStart] ??
        (spanStart > 0 ? styles[spanStart - 1] : undefined)
      lastRemovedStyle = undefined
      if (params.mode === 'track-changes') {
        const ins = createWElement(doc, 'ins')
        setWAttr(ins, 'id', String(revId++))
        setWAttr(ins, 'author', params.author)
        setWAttr(ins, 'date', dateIso)
        ins.appendChild(createTextNodeRun(doc, part.value, insStyle?.rPr, false))
        appendContent(ins)
      } else {
        appendContent(createTextNodeRun(doc, part.value, insStyle?.rPr, false))
      }
    } else {
      const partStyles = targetStyles.slice(oldPos, oldPos + part.value.length)
      oldPos += part.value.length
      lastRemovedStyle = undefined
      for (const r of createStyledRuns(doc, part.value, partStyles, false)) {
        appendContent(r)
      }
    }
  }

  if (suffix) {
    for (const r of createStyledRuns(doc, suffix, suffixStyles, false)) {
      pEl.appendChild(r)
    }
  }

  // Re-ensure preserved media runs remain intact
  for (const m of preservedMedia) {
    if (!m.parentNode) pEl.appendChild(m)
  }

  let commentId: number | undefined
  if (params.comment && params.comment.trim() !== '') {
    commentId = registerCommentEntry(handle, params.comment, params.author, dateIso)
    const first = insertedNodes[0]
    const last = insertedNodes[insertedNodes.length - 1]
    appendCommentAnchorsToParagraph(doc, pEl, commentId, first, last)
  }

  return { changed: true, commentId }
}

/**
 * Produce an in-memory .docx representing the clean ORIGINAL document before any
 * Track Changes (<w:ins> removed, <w:del> unwrapped with <w:delText> converted back to <w:t>),
 * preserving 100% of authentic Word fonts, styles, tables, images and layout.
 */
export async function revertTrackedChangesToOriginalBuffer(buffer: Uint8Array | ArrayBuffer): Promise<Uint8Array> {
  const handle = await loadDocx(buffer)
  const doc = handle.documentXml
  const body = getBodyElement(doc)

  const transformNode = (parent: XmlElement): void => {
    const children: XmlNode[] = []
    for (let c = parent.firstChild; c != null; c = c.nextSibling) children.push(c)

    for (const child of children) {
      if (!isElement(child)) continue
      const name = localNameOf(child)
      if (name === 'ins') {
        parent.removeChild(child)
        continue
      }
      if (name === 'del') {
        // Unwrap <w:del> children and convert <w:delText> -> <w:t>
        const innerNodes: XmlNode[] = []
        for (let d = child.firstChild; d != null; d = d.nextSibling) innerNodes.push(d)
        for (const inner of innerNodes) {
          if (isElement(inner)) {
            const convertDelText = (el: XmlElement): void => {
              const kids: XmlNode[] = []
              for (let k = el.firstChild; k != null; k = k.nextSibling) kids.push(k)
              for (const k of kids) {
                if (!isElement(k)) continue
                if (localNameOf(k) === 'delText') {
                  const t = createWElement(doc, 't')
                  const text = k.textContent ?? ''
                  if (/^\s|\s$|\s{2,}/.test(text)) t.setAttributeNS(XML_NS, 'xml:space', 'preserve')
                  t.textContent = text
                  el.replaceChild(t, k)
                } else {
                  convertDelText(k)
                }
              }
            }
            convertDelText(inner)
          }
          parent.insertBefore(inner, child)
        }
        parent.removeChild(child)
        continue
      }
      transformNode(child)
    }
  }

  transformNode(body)
  return saveDocx(handle)
}
