import {
  classifyParagraphs,
  computeMinimalDiffHunks,
  getHeadingRule,
  normalizeParagraphTextForTemplate,
  PAPER_DIMENSIONS_MM,
  unescapeLiteralNewlines,
  type DiagnosticCategory,
  type DocxCommentRecord,
  type DocumentSnapshot,
  type FormatTemplate,
  type PageSetupInfo,
  type ParagraphAlignment,
  type ParsedParagraph,
} from '@docx-polisher/core'
import { MockWpsDocumentBridge } from './wps-mock.ts'
import type {
  WpsDocumentBridge,
  WpsDocumentInfo,
  WpsEditRequest,
  WpsEditResult,
  WpsFormatApplyOptions,
  WpsFormatApplyResult,
  WpsSelectionContext,
} from './wps-types.ts'

// Minimal structural typings for WPS Writer COM/JS API (Windows + Linux/信创)
interface WpsFont {
  NameFarEast?: string
  NameAscii?: string
  Name?: string
  Size?: number
  Bold?: number | boolean
}

interface WpsParagraphFormat {
  Alignment?: number
  LineSpacingRule?: number
  LineSpacing?: number
  CharacterUnitFirstLineIndent?: number
  FirstLineIndent?: number
  CharacterUnitLeftIndent?: number
  CharacterUnitRightIndent?: number
  LeftIndent?: number
  RightIndent?: number
  SpaceBefore?: number
  SpaceAfter?: number
}

interface WpsField {
  Type?: number
  Code?: { Text?: string; Font?: WpsFont }
  Result?: { Text?: string; Font?: WpsFont }
  Delete?(): void
  Update?(): void
}

interface WpsFields {
  Count?: number
  Item?(index: number): WpsField
  Add?(range: WpsRange, type: number, text?: string, preserveFormatting?: boolean): WpsField | void
  Update?(): void
}

interface WpsRange {
  Text: string
  Start: number
  End: number
  Font: WpsFont
  ParagraphFormat: WpsParagraphFormat
  Fields?: WpsFields
  Paragraphs?: {
    Count: number
    Item(index: number): WpsParagraph
  }
  Collapse?(direction?: number): void
  InsertBefore?(text: string): void
  InsertAfter?(text: string): void
  Delete?(): void
  Select(): void
}

interface WpsParagraph {
  Range: WpsRange
  Format: WpsParagraphFormat
}

interface WpsPageSetup {
  PageWidth: number
  PageHeight: number
  TopMargin: number
  BottomMargin: number
  LeftMargin: number
  RightMargin: number
  FooterDistance?: number
  OddAndEvenPagesHeaderFooter?: number | boolean
  DifferentFirstPageHeaderFooter?: number | boolean
}

interface WpsShape {
  TextFrame?: {
    HasText?: number | boolean
    TextRange?: {
      Text?: string
      Font?: WpsFont
      Fields?: WpsFields
    }
  }
  Delete?(): void
}

interface WpsHeaderFooter {
  Exists?: boolean
  LinkToPrevious?: boolean
  Range?: WpsRange
  PageNumbers?: {
    Count?: number
    Item?(index: number): { Delete?(): void }
    Add?(alignment?: number, firstPage?: boolean): void
  }
  Shapes?: {
    Count?: number
    Item?(index: number): WpsShape
  }
}

interface WpsSection {
  PageSetup?: WpsPageSetup
  Footers?: {
    Item(index: number): WpsHeaderFooter | undefined
  }
}

interface WpsWindow {
  ScrollIntoView?(range: WpsRange, start?: boolean): void
  Activate?(): void
}

interface WpsDocument {
  Name: string
  FullName: string
  TrackRevisions: boolean
  PageSetup: WpsPageSetup
  Paragraphs: {
    Count: number
    Item(index: number): WpsParagraph
  }
  Comments: {
    Count: number
    Item(index: number): {
      Author?: string
      Date?: string
      Range?: { Text?: string }
      Scope?: { Start?: number }
    }
    Add(range: WpsRange, text: string): void
  }
  Sections?: {
    Count: number
    Item(index: number): WpsSection
  }
  ActiveWindow?: WpsWindow | null
  Activate?(): void
  Range(start?: number, end?: number): WpsRange
}

export interface WpsApplication {
  ActiveDocument?: WpsDocument | null
  Selection?: {
    Text?: string
    Range?: WpsRange
    SetRange?(start: number, end: number): void
  }
  UserName?: string
  ScreenUpdating?: boolean
  ScreenRefresh?(): void
  ActiveWindow?: WpsWindow | null
}

export interface WpsFileSystem {
  existsSync?(path: string): boolean
  Exists?(path: string): boolean
  mkdirSync?(path: string): void
  Mkdir?(path: string): void
  readFileString?(path: string): string
  ReadFile?(path: string): string
  writeFileString?(path: string, content: string): void
  WriteFile?(path: string, content: string): void
  writeAsBinaryString?(path: string, binary: string): void
  WriteBinaryFile?(path: string, binary: string): void
}

export interface WpsGlobalHost {
  WpsApplication?: () => WpsApplication | null
  Application?: WpsApplication | null
  CreateTaskPane?: (url: string, title?: string) => WpsTaskPane
  GetTaskPane?: (id: string) => WpsTaskPane | null
  PluginStorage?: {
    getItem(key: string): string | null
    setItem(key: string, value: string): void
  }
  FileSystem?: WpsFileSystem
  Env?: {
    GetAppDataPath?(): string
    GetRootPath?(): string
  }
  OAAssist?: {
    ShellExecute?(target: string): void
  }
  ribbonUI?: {
    InvalidateControl?(id: string): void
  }
}

export interface WpsTaskPane {
  ID: string
  Visible: boolean
  Width?: number
  DockPosition?: number
}

declare global {
  interface Window {
    wps?: WpsGlobalHost
    Application?: WpsApplication
  }
}

const WD_ALIGN_MAP: Record<number, ParagraphAlignment> = {
  0: 'left',
  1: 'center',
  2: 'right',
  3: 'both',
}

const ALIGN_TO_WD: Record<ParagraphAlignment, number> = {
  left: 0,
  center: 1,
  right: 2,
  both: 3,
}

function mmToPt(mm: number): number {
  return (mm / 25.4) * 72
}

function ptToMm(pt: number): number {
  return Math.round(((pt / 72) * 25.4) * 10) / 10
}

function stripParagraphDelimiters(raw: string): string {
  return raw.replace(/[\r\n\x07]+$/g, '')
}

function sanitizeWpsSelectionText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[\r\x0b]/g, '\n')
    .replace(/[\x00-\x08\x0c\x0e-\x1f\u200b-\u200d\ufeff]/g, '')
    .replace(/\n+$/g, '')
}

const IGNORABLE_SPAN_CHAR_RE = /[\s\x00-\x1f\u200b-\u200d\ufeff\u00a0]/

function findSpanOffsetsInText(cleanText: string, targetSpan: string): { start: number; end: number } | null {
  const direct = cleanText.indexOf(targetSpan)
  if (direct >= 0) {
    return { start: direct, end: direct + targetSpan.length }
  }
  const compactTarget = targetSpan.replace(/[\s\x00-\x1f\u200b-\u200d\ufeff\u00a0]+/g, '')
  if (!compactTarget) return null
  let compactClean = ''
  const indexMap: number[] = []
  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i]!
    if (!IGNORABLE_SPAN_CHAR_RE.test(ch)) {
      compactClean += ch
      indexMap.push(i)
    }
  }
  const idx = compactClean.indexOf(compactTarget)
  if (idx < 0) return null
  const start = indexMap[idx]!
  const end = indexMap[idx + compactTarget.length - 1]! + 1
  return { start, end }
}

function trailingDelimiterLength(raw: string): number {
  const m = /[\r\n\x07]+$/.exec(raw)
  return m ? m[0].length : 0
}

function getWpsApp(): WpsApplication | null {
  try {
    if (typeof window === 'undefined') return null
    if (typeof window.wps?.WpsApplication === 'function') {
      return window.wps.WpsApplication() ?? null
    }
    if (window.wps?.Application) return window.wps.Application
    if (window.Application) return window.Application
    return null
  } catch {
    return null
  }
}

function safeNumber(v: unknown): number | undefined {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined
  // WPS/Word uses 9999999 (wdUndefined) when formatting is mixed across runs
  if (Math.abs(v) >= 999999) return undefined
  return v
}

function safeFontName(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  const s = v.trim()
  return s ? s : undefined
}

const TASKPANE_ID_KEY = 'docx_polisher_wps_taskpane_id'
const WD_FIELD_PAGE = 33
const WD_COLLAPSE_START = 1
const WD_HEADER_FOOTER_PRIMARY = 1
const WD_HEADER_FOOTER_FIRST_PAGE = 2
const WD_HEADER_FOOTER_EVEN_PAGES = 3

function isTruthyWpsFlag(v: unknown): boolean {
  return v === true || v === -1 || v === 1
}

function isPageField(field: WpsField | undefined): boolean {
  if (!field) return false
  if (field.Type === WD_FIELD_PAGE) return true
  const code = field.Code?.Text ?? ''
  return /\bPAGE\b/i.test(code)
}

function isLikelyPageNumberShape(shape: WpsShape | undefined): boolean {
  if (!shape) return false
  try {
    const tr = shape.TextFrame?.TextRange
    if (!tr) return false
    const fCount = tr.Fields?.Count ?? 0
    for (let i = 1; i <= fCount; i++) {
      if (isPageField(tr.Fields?.Item?.(i))) return true
    }
    const text = stripParagraphDelimiters(tr.Text ?? '').trim()
    if (!text) return false
    return /^[\s—–\-_·•第页共/\d]+$/.test(text) && /\d/.test(text)
  } catch {
    return false
  }
}

function inspectFooterPageNumberState(footer: WpsHeaderFooter | undefined): {
  hasPageNumber: boolean
  count: number
  font?: string
  sizePt?: number
} {
  if (!footer) return { hasPageNumber: false, count: 0 }

  let pnCount = 0
  try {
    pnCount = footer.PageNumbers?.Count ?? 0
  } catch {
    pnCount = 0
  }

  let rangePageFields = 0
  let font: string | undefined
  let sizePt: number | undefined

  try {
    const fields = footer.Range?.Fields
    const fCount = fields?.Count ?? 0
    for (let i = 1; i <= fCount; i++) {
      const f = fields?.Item?.(i)
      if (isPageField(f)) {
        rangePageFields++
        if (!font) {
          font = safeFontName(f?.Result?.Font?.NameFarEast) ?? safeFontName(f?.Result?.Font?.NameAscii) ?? safeFontName(f?.Result?.Font?.Name)
        }
        if (sizePt === undefined) {
          sizePt = safeNumber(f?.Result?.Font?.Size)
        }
      }
    }
  } catch {
    // ignore
  }

  let shapePageCount = 0
  try {
    const shapes = footer.Shapes
    const sCount = shapes?.Count ?? 0
    for (let i = 1; i <= sCount; i++) {
      const s = shapes?.Item?.(i)
      if (isLikelyPageNumberShape(s)) {
        shapePageCount++
        const trFont = s?.TextFrame?.TextRange?.Font
        if (!font) {
          font = safeFontName(trFont?.NameFarEast) ?? safeFontName(trFont?.NameAscii) ?? safeFontName(trFont?.Name)
        }
        if (sizePt === undefined) {
          sizePt = safeNumber(trFont?.Size)
        }
      }
    }
  } catch {
    // ignore
  }

  // PageNumbers frames often also appear inside Shapes; take max(pnCount, shapePageCount) to avoid double counting a single frame
  const framedCount = Math.max(pnCount, shapePageCount)
  let totalCount = framedCount + rangePageFields

  try {
    const r = footer.Range
    const rawText = stripParagraphDelimiters(r?.Text ?? '').trim()
    if (totalCount === 0 && /\d/.test(rawText)) {
      totalCount = 1
    }
    if (!font) {
      font = safeFontName(r?.Font?.NameFarEast) ?? safeFontName(r?.Font?.NameAscii) ?? safeFontName(r?.Font?.Name)
    }
    if (sizePt === undefined) {
      sizePt = safeNumber(r?.Font?.Size)
    }
  } catch {
    // ignore
  }

  return {
    hasPageNumber: totalCount > 0,
    count: totalCount,
    font,
    sizePt,
  }
}

function clearFooterCompletely(footer: WpsHeaderFooter | undefined): void {
  if (!footer) return
  try {
    const pnCount = footer.PageNumbers?.Count ?? 0
    for (let k = pnCount; k >= 1; k--) {
      try {
        footer.PageNumbers?.Item?.(k)?.Delete?.()
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }

  try {
    const sCount = footer.Shapes?.Count ?? 0
    for (let k = sCount; k >= 1; k--) {
      try {
        const s = footer.Shapes?.Item?.(k)
        if (isLikelyPageNumberShape(s)) {
          s?.Delete?.()
        }
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }

  try {
    const fCount = footer.Range?.Fields?.Count ?? 0
    for (let k = fCount; k >= 1; k--) {
      try {
        footer.Range?.Fields?.Item?.(k)?.Delete?.()
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }

  try {
    if (footer.Range) {
      footer.Range.Text = ''
    }
  } catch {
    // ignore
  }
}

function writeCanonicalFooterPageNumber(
  footer: WpsHeaderFooter | undefined,
  opts: {
    isGbt: boolean
    font: string
    sizePt: number
    align: ParagraphAlignment
    indentSide: 'left' | 'right' | 'none'
  },
): boolean {
  if (!footer?.Range) return false
  clearFooterCompletely(footer)

  const r = footer.Range
  r.Text = ''

  // Insert a clean { PAGE } field at start of the cleared footer (wdFieldPage = 33; empty text avoids "{ PAGE PAGE }")
  let fieldAdded = false
  if (r.Fields?.Add) {
    try {
      const insertRange = footer.Range
      insertRange.Collapse?.(WD_COLLAPSE_START)
      r.Fields.Add(insertRange, WD_FIELD_PAGE, '', true)
      fieldAdded = true
    } catch {
      try {
        const insertRange = footer.Range
        insertRange.Collapse?.(WD_COLLAPSE_START)
        r.Fields.Add(insertRange, WD_FIELD_PAGE)
        fieldAdded = true
      } catch {
        fieldAdded = false
      }
    }
  }

  if (!fieldAdded) {
    return false
  }

  if (opts.isGbt) {
    try {
      footer.Range.InsertBefore?.('— ')
      footer.Range.InsertAfter?.(' —')
    } catch {
      // ignore if build restricts InsertBefore/InsertAfter
    }
  }

  // Force font family (宋体), font size (14pt = 四号), non-bold across entire footer range & field result
  const applyFont = (f?: WpsFont): void => {
    if (!f) return
    f.NameFarEast = opts.font
    f.NameAscii = opts.font
    f.Name = opts.font
    f.Size = opts.sizePt
    f.Bold = 0
  }

  const finalRange = footer.Range
  applyFont(finalRange.Font)

  try {
    const fCount = finalRange.Fields?.Count ?? 0
    for (let i = 1; i <= fCount; i++) {
      const field = finalRange.Fields?.Item?.(i)
      field?.Update?.()
      applyFont(field?.Code?.Font)
      applyFont(field?.Result?.Font)
    }
  } catch {
    // ignore
  }

  const applyParagraphFormat = (pf?: WpsParagraphFormat): void => {
    if (!pf) return
    pf.Alignment = ALIGN_TO_WD[opts.align] ?? 1
    pf.FirstLineIndent = 0
    pf.CharacterUnitFirstLineIndent = 0
    pf.LeftIndent = 0
    pf.RightIndent = 0
    pf.CharacterUnitLeftIndent = opts.indentSide === 'left' ? 1 : 0
    pf.CharacterUnitRightIndent = opts.indentSide === 'right' ? 1 : 0
    pf.SpaceBefore = 0
    pf.SpaceAfter = 0
  }

  try {
    applyParagraphFormat(finalRange.ParagraphFormat)
    const pCount = finalRange.Paragraphs?.Count ?? 0
    for (let i = 1; i <= pCount; i++) {
      const p = finalRange.Paragraphs?.Item(i)
      applyParagraphFormat(p?.Format)
      applyFont(p?.Range?.Font)
    }
  } catch {
    // ignore
  }

  try {
    finalRange.Fields?.Update?.()
  } catch {
    // ignore
  }

  return true
}

/**
 * Apply text changes to a WPS Range using minimal right-to-left character/phrase diff hunks.
 * Benefits:
 * 1) In Track Changes mode, only the actual changed words are marked deleted/inserted instead of redlining the entire paragraph.
 * 2) Untouched characters (e.g., bold lead-in subheadings followed by normal body prose) are NEVER rewritten,
 *    preventing Word/WPS from propagating bold formatting across the entire paragraph.
 */
function applyMinimalDiffToRange(
  doc: WpsDocument,
  targetRange: WpsRange,
  newText: string,
  trackChanges: boolean,
): { changed: boolean; hunkCount: number; commentAnchor: WpsRange } {
  const oldText = stripParagraphDelimiters(targetRange.Text ?? '')
  // Unescape accidental literal "\n" and convert LF/CRLF into native WPS/Word paragraph break CR ("\r")
  const wpsNewText = unescapeLiteralNewlines(newText, oldText)
    .replace(/\r\n/g, '\r')
    .replace(/\n/g, '\r')
  if (oldText === wpsNewText) {
    return { changed: false, hunkCount: 0, commentAnchor: targetRange }
  }

  const hunks = computeMinimalDiffHunks(oldText, wpsNewText, { mergeGapChars: 1 })
  if (hunks.length === 0) {
    return { changed: false, hunkCount: 0, commentAnchor: targetRange }
  }

  const baseStart = targetRange.Start
  const rangeSpan = targetRange.End - targetRange.Start
  const canUseDirectOffsets = rangeSpan === oldText.length

  if (!canUseDirectOffsets) {
    // Fallback when embedded fields/revisions cause non-1:1 char offsets inside targetRange
    doc.TrackRevisions = trackChanges
    targetRange.Text = wpsNewText
    const anchorEnd = trackChanges
      ? Math.max(baseStart, baseStart + wpsNewText.length)
      : baseStart + wpsNewText.length
    return {
      changed: true,
      hunkCount: 1,
      commentAnchor: doc.Range(baseStart, anchorEnd),
    }
  }

  doc.TrackRevisions = trackChanges

  // Apply hunks strictly from RIGHT to LEFT so earlier offsets stay 100% valid even while TrackRevisions is active
  for (let i = hunks.length - 1; i >= 0; i--) {
    const hunk = hunks[i]!
    const subStart = baseStart + hunk.oldStart
    const subEnd = baseStart + hunk.oldEnd
    const subRange = doc.Range(subStart, subEnd)

    // Guard against bold-lead-in contagion at bold/non-bold boundaries
    let boundaryNonBold = false
    try {
      if (hunk.oldStart === hunk.oldEnd && subEnd < targetRange.End) {
        const rightChar = doc.Range(subEnd, subEnd + 1)
        const rb = rightChar.Font?.Bold
        if (rb === false || rb === 0) {
          boundaryNonBold = true
        }
      } else if (hunk.oldEnd > hunk.oldStart) {
        const spanBold = subRange.Font?.Bold
        if (typeof spanBold === 'number' && Math.abs(spanBold) >= 999999) {
          const tailChar = doc.Range(subEnd - 1, subEnd)
          const tb = tailChar.Font?.Bold
          if (tb === false || tb === 0) {
            boundaryNonBold = true
          }
        }
      }
    } catch {
      // ignore read-only font inspection errors
    }

    if (hunk.newText === '') {
      if (typeof subRange.Delete === 'function') {
        subRange.Delete()
      } else {
        subRange.Text = ''
      }
    } else {
      subRange.Text = hunk.newText
      if (boundaryNonBold) {
        try {
          const insertedEnd = trackChanges
            ? subStart + hunk.oldText.length + hunk.newText.length
            : subStart + hunk.newText.length
          const insertedStart = trackChanges ? subStart + hunk.oldText.length : subStart
          if (insertedEnd > insertedStart) {
            doc.Range(insertedStart, insertedEnd).Font.Bold = 0
          }
        } catch {
          // ignore
        }
      }
    }
  }

  // Anchor comment neatly onto the first modified phrase instead of the full paragraph
  const first = hunks[0]!
  const anchorStart = baseStart + first.oldStart
  const anchorLen = Math.max(
    1,
    trackChanges ? first.oldText.length + first.newText.length : first.newText.length || 1,
  )
  const commentAnchor = doc.Range(anchorStart, anchorStart + anchorLen)
  return { changed: true, hunkCount: hunks.length, commentAnchor }
}

export function setCurrentTaskPaneWidth(width: number): boolean {
  try {
    const host = window.wps
    if (!host?.GetTaskPane) return false
    const paneId = host.PluginStorage?.getItem(TASKPANE_ID_KEY)
    if (!paneId) return false
    const pane = host.GetTaskPane(paneId)
    if (!pane) return false
    pane.Width = width
    return true
  } catch {
    return false
  }
}

export class RealWpsDocumentBridge implements WpsDocumentBridge {
  readonly isRealWps = true
  private readonly appProvider: () => WpsApplication | null

  constructor(appProvider: () => WpsApplication | null = getWpsApp) {
    this.appProvider = appProvider
  }

  private requireDoc(): { app: WpsApplication; doc: WpsDocument } {
    const app = this.appProvider()
    if (!app) {
      throw new Error('未检测到 WPS Office 宿主环境')
    }
    const doc = app.ActiveDocument
    if (!doc) {
      throw new Error('当前 WPS 中没有打开的文档，请先打开一个 .docx 文档')
    }
    return { app, doc }
  }

  getDocumentInfo(): WpsDocumentInfo {
    const { doc } = this.requireDoc()
    return {
      name: doc.Name || '未命名文档.docx',
      fullName: doc.FullName || doc.Name || 'wps://active.docx',
      paragraphCount: doc.Paragraphs.Count,
      isMock: false,
    }
  }

  getSelection(): WpsSelectionContext {
    const { app, doc } = this.requireDoc()
    const sel = app.Selection
    const text = sanitizeWpsSelectionText(sel?.Text ?? sel?.Range?.Text ?? '')
    const selStart = sel?.Range?.Start
    const selEnd = sel?.Range?.End
    const documentFullName = doc.FullName || doc.Name || 'wps://active.docx'

    let paragraphIndex: number | undefined
    let endParagraphIndex: number | undefined
    let selectedParagraphs: Array<{ index: number; text: string }> | undefined
    let contextBefore: string | undefined
    let contextAfter: string | undefined

    const findParaIndexAt = (pos: number, count: number): number | undefined => {
      if (count <= 0) return undefined
      let lo = 1
      let hi = count
      while (lo <= hi) {
        const mid = (lo + hi) >> 1
        const r = doc.Paragraphs.Item(mid).Range
        if (pos < r.Start) {
          hi = mid - 1
        } else if (pos >= r.End && !(r.Start === r.End && pos === r.Start)) {
          lo = mid + 1
        } else {
          return mid - 1
        }
      }
      // Handle caret positioned exactly at the end of the last paragraph
      const lastRange = doc.Paragraphs.Item(count).Range
      if (pos === lastRange.End) return count - 1
      return undefined
    }

    if (typeof selStart === 'number') {
      const count = doc.Paragraphs.Count
      paragraphIndex = findParaIndexAt(selStart, count)
      if (paragraphIndex !== undefined) {
        if (paragraphIndex > 0) {
          contextBefore = stripParagraphDelimiters(doc.Paragraphs.Item(paragraphIndex).Range.Text)
        }
        const endPos = typeof selEnd === 'number' && selEnd > selStart ? selEnd - 1 : selStart
        const foundEnd = findParaIndexAt(endPos, count) ?? paragraphIndex
        const lastIdx = Math.max(paragraphIndex, foundEnd)
        endParagraphIndex = lastIdx
        if (lastIdx + 2 <= count) {
          contextAfter = stripParagraphDelimiters(doc.Paragraphs.Item(lastIdx + 2).Range.Text)
        }
        selectedParagraphs = []
        for (let i = paragraphIndex; i <= lastIdx; i++) {
          selectedParagraphs.push({
            index: i,
            text: stripParagraphDelimiters(doc.Paragraphs.Item(i + 1).Range.Text ?? ''),
          })
        }
      }
    }

    return {
      text,
      paragraphIndex,
      endParagraphIndex,
      selectedParagraphs,
      selectionStart: selStart,
      selectionEnd: selEnd,
      documentFullName,
      contextBefore,
      contextAfter,
    }
  }

  readSnapshot(template: FormatTemplate): DocumentSnapshot {
    const { doc } = this.requireDoc()
    const ps = doc.PageSetup

    let hasFooterPageNumber = false
    let pageNumberDuplex = false
    let pageNumberFont: string | undefined
    let pageNumberSizePt: number | undefined
    let pageNumberCount = 0
    let pageNumberDuplicate = false
    try {
      const secCount = doc.Sections?.Count ?? 0
      const firstSec = secCount > 0 ? doc.Sections!.Item(1) : undefined
      const rawDuplex = ps.OddAndEvenPagesHeaderFooter ?? firstSec?.PageSetup?.OddAndEvenPagesHeaderFooter
      pageNumberDuplex = isTruthyWpsFlag(rawDuplex)

      if (firstSec) {
        const primary = inspectFooterPageNumberState(firstSec.Footers?.Item(WD_HEADER_FOOTER_PRIMARY))
        const even = pageNumberDuplex
          ? inspectFooterPageNumberState(firstSec.Footers?.Item(WD_HEADER_FOOTER_EVEN_PAGES))
          : { hasPageNumber: false, count: 0 }

        hasFooterPageNumber = primary.hasPageNumber || even.hasPageNumber
        pageNumberCount = Math.max(primary.count, even.count)
        pageNumberDuplicate = primary.count > 1 || even.count > 1
        pageNumberFont = primary.font ?? even.font
        pageNumberSizePt = primary.sizePt ?? even.sizePt
      }
    } catch {
      // Some protected views restrict footer inspection
    }

    const page: PageSetupInfo = {
      widthMm: safeNumber(ps.PageWidth) !== undefined ? ptToMm(ps.PageWidth) : undefined,
      heightMm: safeNumber(ps.PageHeight) !== undefined ? ptToMm(ps.PageHeight) : undefined,
      marginTopMm: safeNumber(ps.TopMargin) !== undefined ? ptToMm(ps.TopMargin) : undefined,
      marginBottomMm: safeNumber(ps.BottomMargin) !== undefined ? ptToMm(ps.BottomMargin) : undefined,
      marginLeftMm: safeNumber(ps.LeftMargin) !== undefined ? ptToMm(ps.LeftMargin) : undefined,
      marginRightMm: safeNumber(ps.RightMargin) !== undefined ? ptToMm(ps.RightMargin) : undefined,
      hasFooterPageNumber,
      pageNumberDuplex,
      pageNumberFont,
      pageNumberSizePt,
      pageNumberDuplicate,
      pageNumberCount,
    }

    const count = doc.Paragraphs.Count
    const rawItems: Array<{
      text: string
      align?: string
      zhFont?: string
      enFont?: string
      fontSizePt?: number
      bold?: boolean
      lineRule?: string
      linePt?: number
      lineMultiple?: number
      firstLineChars?: number
      firstLinePt?: number
    }> = []

    for (let i = 1; i <= count; i++) {
      const p = doc.Paragraphs.Item(i)
      const r = p.Range
      const text = stripParagraphDelimiters(r.Text ?? '')
      const pf = p.Format
      const font = r.Font

      const alignCode = safeNumber(pf?.Alignment)
      const align = alignCode !== undefined ? WD_ALIGN_MAP[alignCode] : undefined

      const spacingRuleCode = safeNumber(pf?.LineSpacingRule)
      const spacingVal = safeNumber(pf?.LineSpacing)
      let lineRule: string | undefined
      let linePt: number | undefined
      let lineMultiple: number | undefined
      if (spacingRuleCode === 4) {
        lineRule = 'exact'
        linePt = spacingVal
      } else if (spacingRuleCode === 0) {
        lineRule = 'multiple'
        lineMultiple = 1
      } else if (spacingRuleCode === 1) {
        lineRule = 'multiple'
        lineMultiple = 1.5
      } else if (spacingRuleCode === 2) {
        lineRule = 'multiple'
        lineMultiple = 2
      } else if (spacingRuleCode === 5 && spacingVal !== undefined) {
        lineRule = 'multiple'
        lineMultiple = Math.round((spacingVal / 12) * 100) / 100
      }

      const boldRaw = font?.Bold
      const bold = boldRaw === true || boldRaw === -1 || boldRaw === 1
        ? true
        : boldRaw === false || boldRaw === 0
          ? false
          : undefined

      rawItems.push({
        text,
        align,
        zhFont: safeFontName(font?.NameFarEast) ?? safeFontName(font?.Name),
        enFont: safeFontName(font?.NameAscii) ?? safeFontName(font?.Name),
        fontSizePt: safeNumber(font?.Size),
        bold,
        lineRule,
        linePt,
        lineMultiple,
        firstLineChars: safeNumber(pf?.CharacterUnitFirstLineIndent),
        firstLinePt: safeNumber(pf?.FirstLineIndent),
      })
    }

    const roles = classifyParagraphs(rawItems.map(p => p.text), template)
    const paragraphs: ParsedParagraph[] = rawItems.map((p, idx) => ({
      index: idx,
      text: p.text,
      originalText: p.text,
      revisedText: p.text,
      segments: [{ kind: 'normal', text: p.text }],
      role: roles[idx] ?? 'body',
      align: p.align,
      zhFont: p.zhFont,
      enFont: p.enFont,
      fontSizePt: p.fontSizePt,
      bold: p.bold,
      lineRule: p.lineRule,
      linePt: p.linePt,
      lineMultiple: p.lineMultiple,
      firstLineChars: p.firstLineChars,
      firstLinePt: p.firstLinePt,
    }))

    const comments: DocxCommentRecord[] = []
    try {
      const cCount = doc.Comments?.Count ?? 0
      for (let i = 1; i <= cCount; i++) {
        const c = doc.Comments.Item(i)
        comments.push({
          id: String(i),
          author: c.Author || '未知作者',
          date: c.Date,
          text: stripParagraphDelimiters(c.Range?.Text ?? ''),
        })
      }
    } catch {
      // ignore
    }

    return {
      filePath: doc.FullName || doc.Name || 'wps://active.docx',
      page,
      paragraphs,
      comments,
    }
  }

  navigateToParagraph(paragraphIndex: number, targetText?: string): void {
    const { app, doc } = this.requireDoc()
    const count = doc.Paragraphs.Count
    if (count <= 0) return

    let idx1 = Math.max(1, Math.min(count, paragraphIndex + 1))
    const probe = targetText?.trim() ?? ''
    let matchedSpanOffsets: { start: number; end: number } | null = null

    if (probe) {
      const probeNeedle = probe.length > 60 ? probe.slice(0, 60) : probe
      const checkParagraph = (i1: number): { start: number; end: number } | null => {
        const clean = stripParagraphDelimiters(doc.Paragraphs.Item(i1).Range.Text ?? '')
        if (!clean) return null
        return findSpanOffsetsInText(clean, probe) ?? findSpanOffsetsInText(clean, probeNeedle)
      }

      matchedSpanOffsets = checkParagraph(idx1)
      if (!matchedSpanOffsets) {
        // Recover from paragraph index drift (e.g. after earlier edits inserted/deleted paragraphs)
        for (let delta = 1; delta < count; delta++) {
          const up = idx1 - delta
          if (up >= 1) {
            const hit = checkParagraph(up)
            if (hit) {
              idx1 = up
              matchedSpanOffsets = hit
              break
            }
          }
          const down = idx1 + delta
          if (down <= count) {
            const hit = checkParagraph(down)
            if (hit) {
              idx1 = down
              matchedSpanOffsets = hit
              break
            }
          }
        }
      }
    }

    const pRange = doc.Paragraphs.Item(idx1).Range
    const rawText = pRange.Text ?? ''
    const trimLen = trailingDelimiterLength(rawText)
    const safeEnd = Math.max(pRange.Start, pRange.End - trimLen)

    let target: WpsRange = safeEnd >= pRange.Start && trimLen > 0
      ? doc.Range(pRange.Start, safeEnd)
      : pRange

    if (
      matchedSpanOffsets &&
      pRange.Start + matchedSpanOffsets.end <= safeEnd &&
      matchedSpanOffsets.end > matchedSpanOffsets.start
    ) {
      target = doc.Range(pRange.Start + matchedSpanOffsets.start, pRange.Start + matchedSpanOffsets.end)
    }

    // Activate document & window first so WPS repaints selection & scrolls even when invoked from TaskPane WebView
    try {
      doc.Activate?.()
    } catch {
      // ignore
    }
    const windows = [doc.ActiveWindow, app.ActiveWindow].filter(
      (w, idx, arr): w is WpsWindow => Boolean(w) && arr.indexOf(w) === idx,
    )
    for (const win of windows) {
      try {
        win.Activate?.()
        break
      } catch {
        // ignore
      }
    }

    try {
      target.Select()
    } catch {
      try {
        pRange.Select()
      } catch {
        // ignore
      }
    }

    try {
      app.Selection?.SetRange?.(target.Start, target.End)
    } catch {
      // ignore on builds without Selection.SetRange
    }

    // Try 2-arg ScrollIntoView(target, true) first, then 1-arg ScrollIntoView(target) across doc/app windows
    let scrolled = false
    for (const win of windows) {
      if (typeof win.ScrollIntoView !== 'function') continue
      try {
        win.ScrollIntoView(target, true)
        scrolled = true
        break
      } catch {
        try {
          win.ScrollIntoView(target)
          scrolled = true
          break
        } catch {
          // try next window candidate
        }
      }
    }
    if (!scrolled) {
      try {
        app.ActiveWindow?.ScrollIntoView?.(pRange)
      } catch {
        // ignore
      }
    }

    try {
      app.ScreenRefresh?.()
    } catch {
      // ignore
    }
  }

  private resolveParagraphRange(
    doc: WpsDocument,
    paragraphIndex: number,
    targetSpan?: string,
    selectionStart?: number,
    selectionEnd?: number,
  ): WpsRange {
    if (paragraphIndex < 0 || paragraphIndex >= doc.Paragraphs.Count) {
      throw new Error('无法定位目标段落，请重新划选文本或刷新审阅列表')
    }
    const pRange = doc.Paragraphs.Item(paragraphIndex + 1).Range
    const rawText = pRange.Text ?? ''
    const trimLen = trailingDelimiterLength(rawText)
    const cleanText = stripParagraphDelimiters(rawText)
    const safeEnd = Math.max(pRange.Start, pRange.End - trimLen)

    if (targetSpan) {
      const offsets = findSpanOffsetsInText(cleanText, targetSpan)
      if (offsets) {
        return doc.Range(pRange.Start + offsets.start, pRange.Start + offsets.end)
      }
    }

    if (
      typeof selectionStart === 'number' &&
      typeof selectionEnd === 'number' &&
      selectionStart >= pRange.Start &&
      selectionEnd <= safeEnd &&
      selectionEnd > selectionStart
    ) {
      return doc.Range(selectionStart, selectionEnd)
    }

    return doc.Range(pRange.Start, safeEnd)
  }

  private resolveTargetRange(doc: WpsDocument, app: WpsApplication, req: WpsEditRequest): WpsRange {
    if (req.target === 'selection') {
      const selRange = app.Selection?.Range
      if (selRange && stripParagraphDelimiters(selRange.Text ?? '').length > 0) {
        const trimLen = trailingDelimiterLength(selRange.Text ?? '')
        if (trimLen > 0 && selRange.End - trimLen >= selRange.Start) {
          return doc.Range(selRange.Start, selRange.End - trimLen)
        }
        return selRange
      }
    }

    const idx = req.paragraphIndex
    if (idx === undefined || idx < 0 || idx >= doc.Paragraphs.Count) {
      throw new Error('无法定位目标段落，请重新划选文本或刷新审阅列表')
    }
    return this.resolveParagraphRange(doc, idx, req.targetSpan, req.selectionStart, req.selectionEnd)
  }

  applyEdit(req: WpsEditRequest): WpsEditResult {
    const { app, doc } = this.requireDoc()
    const prevTrack = doc.TrackRevisions
    const prevUser = app.UserName
    const author = req.authorName?.trim()

    try {
      if (author) {
        try {
          app.UserName = author
        } catch {
          // Read-only in some restricted builds
        }
      }

      // Multi-paragraph edit path: apply per-paragraph minimal diff in reverse order to protect paragraph/table/bold formatting
      const multiEntries: Array<{ paragraphIndex: number; matchedSpan?: string }> =
        req.paragraphMatches && req.paragraphMatches.length > 1
          ? req.paragraphMatches
          : req.paragraphIndex !== undefined &&
              req.endParagraphIndex !== undefined &&
              req.endParagraphIndex > req.paragraphIndex
            ? Array.from(
                { length: req.endParagraphIndex - req.paragraphIndex + 1 },
                (_, offset) => ({ paragraphIndex: req.paragraphIndex! + offset }),
              )
            : []

      if (multiEntries.length > 1) {
        const validEntries = multiEntries.filter(
          e => e.paragraphIndex >= 0 && e.paragraphIndex < doc.Paragraphs.Count,
        )
        if (validEntries.length === 0) {
          throw new Error('无法定位目标段落，请重新划选文本或刷新审阅列表')
        }

        if (req.action === 'comment-only') {
          const firstEntry = validEntries[0]!
          const anchor = this.resolveParagraphRange(doc, firstEntry.paragraphIndex, firstEntry.matchedSpan)
          doc.Comments.Add(anchor, req.reason?.trim() || req.suggestedText)
          return { applied: true, message: `已对第 ${validEntries[0]!.paragraphIndex + 1}–${validEntries[validEntries.length - 1]!.paragraphIndex + 1} 段写入 WPS 原生批注` }
        }

        const normalizedSuggested = unescapeLiteralNewlines(req.suggestedText, req.originalText)
          .replace(/\r\n/g, '\n')
          .replace(/\r/g, '\n')
        const rawLines = normalizedSuggested.split('\n')
        const nonEmptyLines = rawLines.filter(l => l.trim().length > 0)

        let mappedTexts: string[]
        if (rawLines.length === validEntries.length) {
          mappedTexts = rawLines
        } else if (nonEmptyLines.length === validEntries.length) {
          mappedTexts = nonEmptyLines
        } else {
          // Gracefully align when AI merged or split lines across paragraphs without breaking paragraph/table boundaries
          mappedTexts = validEntries.map((_, idx) => {
            if (idx < nonEmptyLines.length - 1) return nonEmptyLines[idx]!
            if (idx === validEntries.length - 1) {
              return nonEmptyLines.slice(idx).join('\n')
            }
            return nonEmptyLines[idx] ?? ''
          })
        }

        const trackChanges = req.action === 'track-changes'
        let totalHunks = 0
        let firstCommentAnchor: WpsRange | undefined

        // Apply strictly from bottom paragraph to top paragraph so earlier offsets never shift
        for (let i = validEntries.length - 1; i >= 0; i--) {
          const entry = validEntries[i]!
          const targetRange = this.resolveParagraphRange(doc, entry.paragraphIndex, entry.matchedSpan)
          const diffRes = applyMinimalDiffToRange(doc, targetRange, mappedTexts[i] ?? '', trackChanges)
          if (diffRes.changed) {
            totalHunks += diffRes.hunkCount
            firstCommentAnchor = diffRes.commentAnchor
          }
        }

        if (trackChanges && req.reason?.trim()) {
          const anchor =
            firstCommentAnchor ??
            this.resolveParagraphRange(doc, validEntries[0]!.paragraphIndex, validEntries[0]!.matchedSpan)
          doc.Comments.Add(anchor, req.reason.trim())
        }

        if (trackChanges) {
          return {
            applied: true,
            message:
              totalHunks > 0
                ? `已跨 ${validEntries.length} 段按最小改动写入 ${totalHunks} 处 WPS 原生修订${req.reason?.trim() ? '与批注' : ''}`
                : '内容与原文一致，已仅写入批注',
          }
        }
        return {
          applied: true,
          message:
            totalHunks > 0
              ? `已跨 ${validEntries.length} 段局部替换 ${totalHunks} 处字词（保留原段混合格式）`
              : '内容与原文一致，无需替换',
        }
      }

      const targetRange = this.resolveTargetRange(doc, app, req)

      if (req.action === 'comment-only') {
        doc.Comments.Add(targetRange, req.reason?.trim() || req.suggestedText)
        return { applied: true, message: '已写入 WPS 原生批注' }
      }

      if (req.action === 'track-changes') {
        const diffRes = applyMinimalDiffToRange(doc, targetRange, req.suggestedText, true)
        if (req.reason?.trim()) {
          doc.Comments.Add(diffRes.commentAnchor, req.reason.trim())
        }
        return {
          applied: true,
          message: diffRes.changed
            ? `已按最小改动写入 ${diffRes.hunkCount} 处 WPS 原生修订${req.reason?.trim() ? '与批注' : ''}`
            : '内容与原文一致，已仅写入批注',
        }
      }

      // Direct replace without TrackRevisions — still uses minimal diff to preserve inline bold/formatting
      const diffRes = applyMinimalDiffToRange(doc, targetRange, req.suggestedText, false)
      return {
        applied: true,
        message: diffRes.changed
          ? `已局部替换 ${diffRes.hunkCount} 处字词（保留原段混合格式）`
          : '内容与原文一致，无需替换',
      }
    } finally {
      try {
        doc.TrackRevisions = prevTrack
      } catch {
        // ignore
      }
      if (prevUser !== undefined) {
        try {
          app.UserName = prevUser
        } catch {
          // ignore
        }
      }
    }
  }

  applyFormatTemplate(
    template: FormatTemplate,
    options?: WpsFormatApplyOptions,
  ): WpsFormatApplyResult {
    const { app, doc } = this.requireDoc()
    const allowed = options?.categories ? new Set<DiagnosticCategory>(options.categories) : undefined
    const allow = (cat: DiagnosticCategory): boolean => !allowed || allowed.has(cat)

    let pageUpdated = false
    let paragraphsUpdated = 0
    let textsNormalized = 0
    let footerInserted = false
    let commentsAdded = 0

    const prevScreenUpdating = app.ScreenUpdating
    const prevTrack = doc.TrackRevisions

    try {
      try {
        app.ScreenUpdating = false
      } catch {
        // ignore
      }
      doc.TrackRevisions = false

      if (allow('page')) {
        const dim = PAPER_DIMENSIONS_MM[template.page.paperSize]
        const ps = doc.PageSetup
        ps.PageWidth = mmToPt(dim.widthMm)
        ps.PageHeight = mmToPt(dim.heightMm)
        ps.TopMargin = mmToPt(template.page.marginTopMm)
        ps.BottomMargin = mmToPt(template.page.marginBottomMm)
        ps.LeftMargin = mmToPt(template.page.marginLeftMm)
        ps.RightMargin = mmToPt(template.page.marginRightMm)
        pageUpdated = true
      }

      if (allow('page-number') && template.page.pageNumberStyle !== 'none') {
        try {
          const isGbt = template.page.pageNumberStyle === 'gbt'
          const isDuplex = template.page.pageNumberDuplex ?? isGbt
          const font = template.page.pageNumberFont ?? (isGbt ? '宋体' : template.body.enFont)
          const sizePt = template.page.pageNumberSizePt ?? (isGbt ? 14 : 10.5)
          const secCount = doc.Sections?.Count ?? 0

          try {
            doc.PageSetup.OddAndEvenPagesHeaderFooter = isDuplex ? -1 : 0
            doc.PageSetup.DifferentFirstPageHeaderFooter = 0
          } catch {
            // ignore if read-only at document level
          }

          for (let s = 1; s <= secCount; s++) {
            const section = doc.Sections!.Item(s)
            try {
              if (section.PageSetup) {
                section.PageSetup.OddAndEvenPagesHeaderFooter = isDuplex ? -1 : 0
                section.PageSetup.DifferentFirstPageHeaderFooter = 0
              }
            } catch {
              // ignore
            }

            const primaryFooter = section.Footers?.Item(WD_HEADER_FOOTER_PRIMARY)
            const firstFooter = section.Footers?.Item(WD_HEADER_FOOTER_FIRST_PAGE)
            const evenFooter = section.Footers?.Item(WD_HEADER_FOOTER_EVEN_PAGES)

            // Always wipe stale first-page footer so page 1 never shows duplicate/mismatched page numbers
            clearFooterCompletely(firstFooter)

            if (s > 1) {
              // Clear any stale unlinked section footers and link to section 1 for clean continuity
              clearFooterCompletely(primaryFooter)
              clearFooterCompletely(evenFooter)
              try {
                if (primaryFooter) primaryFooter.LinkToPrevious = true
                if (evenFooter) evenFooter.LinkToPrevious = true
                continue
              } catch {
                // Fall through and write canonical footer directly if LinkToPrevious is unavailable
              }
            }

            if (isDuplex) {
              const oddOk = writeCanonicalFooterPageNumber(primaryFooter, {
                isGbt,
                font,
                sizePt,
                align: 'right',
                indentSide: 'right',
              })
              const evenOk = writeCanonicalFooterPageNumber(evenFooter, {
                isGbt,
                font,
                sizePt,
                align: 'left',
                indentSide: 'left',
              })
              if (oddOk || evenOk) footerInserted = true
            } else {
              clearFooterCompletely(evenFooter)
              const ok = writeCanonicalFooterPageNumber(primaryFooter, {
                isGbt,
                font,
                sizePt,
                align: 'center',
                indentSide: 'none',
              })
              if (ok) footerInserted = true
            }
          }
        } catch {
          // ignore if document section restricts footer editing
        }
      }

      const count = doc.Paragraphs.Count
      const texts: string[] = []
      for (let i = 1; i <= count; i++) {
        texts.push(stripParagraphDelimiters(doc.Paragraphs.Item(i).Range.Text ?? ''))
      }
      const roles = classifyParagraphs(texts, template)

      const applyStyle = (
        p: WpsParagraph,
        spec: {
          zhFont: string
          enFont: string
          fontSizePt: number
          bold: boolean
          align: ParagraphAlignment
          firstLineChars: number
          spaceBeforePt?: number
          spaceAfterPt?: number
          lineRule?: 'exact' | 'multiple'
          lineValue?: number
        },
      ): void => {
        const r = p.Range
        const pf = p.Format
        r.Font.NameFarEast = spec.zhFont
        r.Font.NameAscii = spec.enFont
        r.Font.Size = spec.fontSizePt
        r.Font.Bold = spec.bold ? -1 : 0

        pf.Alignment = ALIGN_TO_WD[spec.align] ?? 3
        pf.FirstLineIndent = 0
        pf.CharacterUnitFirstLineIndent = spec.firstLineChars
        if (spec.spaceBeforePt !== undefined) pf.SpaceBefore = spec.spaceBeforePt
        if (spec.spaceAfterPt !== undefined) pf.SpaceAfter = spec.spaceAfterPt
        if (spec.lineRule === 'exact' && spec.lineValue) {
          pf.LineSpacingRule = 4
          pf.LineSpacing = spec.lineValue
        } else if (spec.lineRule === 'multiple' && spec.lineValue) {
          pf.LineSpacingRule = 5
          pf.LineSpacing = spec.lineValue * 12
        }
        paragraphsUpdated++
      }

      for (let i = 0; i < count; i++) {
        const role = roles[i] ?? 'body'
        if (role === 'blank') continue
        const p = doc.Paragraphs.Item(i + 1)
        const rawText = p.Range.Text ?? ''
        const cleanText = stripParagraphDelimiters(rawText)

        const normalized = normalizeParagraphTextForTemplate(cleanText, role, template, {
          fixSpacing: allow('spacing'),
          fixPunctuation: allow('punctuation'),
          fixDate: allow('date'),
          fixHeading: allow('heading'),
          fixTitle: allow('title'),
          fixSalutation: allow('salutation'),
        })
        if (normalized !== cleanText) {
          const trimLen = trailingDelimiterLength(rawText)
          const safeEnd = Math.max(p.Range.Start, p.Range.End - trimLen)
          applyMinimalDiffToRange(doc, doc.Range(p.Range.Start, safeEnd), normalized, false)
          textsNormalized++
        }

        if (role === 'title' && allow('title')) {
          const r = getHeadingRule(template, 0)
          if (r) {
            applyStyle(p, {
              ...r,
              lineRule: template.body.lineRule,
              lineValue: template.body.lineValue,
            })
          }
        } else if (role === 'salutation' && allow('salutation') && template.salutation.enabled) {
          applyStyle(p, {
            zhFont: template.salutation.zhFont,
            enFont: template.body.enFont,
            fontSizePt: template.salutation.fontSizePt,
            bold: false,
            align: 'left',
            firstLineChars: template.salutation.firstLineChars,
            lineRule: template.body.lineRule,
            lineValue: template.body.lineValue,
          })
        } else if (
          (role === 'heading1' || role === 'heading2' || role === 'heading3' || role === 'heading4') &&
          allow('heading')
        ) {
          const level = Number(role.slice('heading'.length)) as 1 | 2 | 3 | 4
          const r = getHeadingRule(template, level)
          if (r) {
            applyStyle(p, {
              ...r,
              lineRule: template.body.lineRule,
              lineValue: template.body.lineValue,
            })
          }
        } else if (role === 'body' && allow('body')) {
          applyStyle(p, {
            zhFont: template.body.zhFont,
            enFont: template.body.enFont,
            fontSizePt: template.body.fontSizePt,
            bold: false,
            align: template.body.align,
            firstLineChars: template.body.firstLineChars,
            spaceBeforePt: template.body.spaceBeforePt,
            spaceAfterPt: template.body.spaceAfterPt,
            lineRule: template.body.lineRule,
            lineValue: template.body.lineValue,
          })
        }
      }

      if (options?.addFormatComments && count > 0) {
        const firstRange = doc.Paragraphs.Item(1).Range
        doc.Comments.Add(
          firstRange,
          `已按「${template.name}」执行规范排版（修正 ${paragraphsUpdated} 段样式，规范化 ${textsNormalized} 段文本）`,
        )
        commentsAdded = 1
      }
    } finally {
      try {
        doc.TrackRevisions = prevTrack
      } catch {
        // ignore
      }
      try {
        app.ScreenUpdating = prevScreenUpdating ?? true
      } catch {
        // ignore
      }
    }

    return {
      pageUpdated,
      paragraphsUpdated,
      textsNormalized,
      footerInserted,
      commentsAdded,
    }
  }
}

let cachedBridge: WpsDocumentBridge | undefined

export function getWpsBridge(): WpsDocumentBridge {
  if (cachedBridge) return cachedBridge
  cachedBridge = getWpsApp() ? new RealWpsDocumentBridge() : new MockWpsDocumentBridge()
  return cachedBridge
}
