import {
  classifyParagraphs,
  getHeadingRule,
  normalizeParagraphTextForTemplate,
  PAPER_DIMENSIONS_MM,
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
  SpaceBefore?: number
  SpaceAfter?: number
}

interface WpsRange {
  Text: string
  Start: number
  End: number
  Font: WpsFont
  ParagraphFormat: WpsParagraphFormat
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
    Item(index: number): {
      Footers?: {
        Item(index: number): {
          Range?: { Text?: string; Fields?: { Count?: number; Add?(r: WpsRange, type: number, text?: string): void } }
          PageNumbers?: { Count?: number; Add?(alignment?: number, firstPage?: boolean): void }
        }
      }
    }
  }
  Range(start?: number, end?: number): WpsRange
}

interface WpsApplication {
  ActiveDocument?: WpsDocument | null
  Selection?: {
    Text?: string
    Range?: WpsRange
  }
  UserName?: string
  ScreenUpdating?: boolean
  ActiveWindow?: {
    ScrollIntoView?(range: WpsRange, start?: boolean): void
  }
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

export class RealWpsDocumentBridge implements WpsDocumentBridge {
  readonly isRealWps = true

  private requireDoc(): { app: WpsApplication; doc: WpsDocument } {
    const app = getWpsApp()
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
    const text = stripParagraphDelimiters(sel?.Text ?? sel?.Range?.Text ?? '')
    const selStart = sel?.Range?.Start

    let paragraphIndex: number | undefined
    let contextBefore: string | undefined
    let contextAfter: string | undefined

    if (typeof selStart === 'number') {
      const count = doc.Paragraphs.Count
      // Binary search 1-based paragraphs by Start/End for fast lookup on 150+ paragraph docs
      let lo = 1
      let hi = count
      while (lo <= hi) {
        const mid = (lo + hi) >> 1
        const r = doc.Paragraphs.Item(mid).Range
        if (selStart < r.Start) {
          hi = mid - 1
        } else if (selStart >= r.End) {
          lo = mid + 1
        } else {
          paragraphIndex = mid - 1
          break
        }
      }
      if (paragraphIndex !== undefined) {
        if (paragraphIndex > 0) {
          contextBefore = stripParagraphDelimiters(doc.Paragraphs.Item(paragraphIndex).Range.Text)
        }
        if (paragraphIndex + 2 <= count) {
          contextAfter = stripParagraphDelimiters(doc.Paragraphs.Item(paragraphIndex + 2).Range.Text)
        }
      }
    }

    return { text, paragraphIndex, contextBefore, contextAfter }
  }

  readSnapshot(template: FormatTemplate): DocumentSnapshot {
    const { doc } = this.requireDoc()
    const ps = doc.PageSetup

    let hasFooterPageNumber = false
    try {
      const secCount = doc.Sections?.Count ?? 0
      if (secCount > 0) {
        const footer = doc.Sections!.Item(1).Footers?.Item(1)
        const pnCount = footer?.PageNumbers?.Count ?? 0
        const fieldCount = footer?.Range?.Fields?.Count ?? 0
        const footerText = (footer?.Range?.Text ?? '').trim()
        hasFooterPageNumber = pnCount > 0 || fieldCount > 0 || /\d/.test(footerText)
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

  navigateToParagraph(paragraphIndex: number): void {
    const { app, doc } = this.requireDoc()
    const idx1 = paragraphIndex + 1
    if (idx1 < 1 || idx1 > doc.Paragraphs.Count) return
    const pRange = doc.Paragraphs.Item(idx1).Range
    const trimLen = trailingDelimiterLength(pRange.Text ?? '')
    const target = trimLen > 0 && pRange.End - trimLen >= pRange.Start
      ? doc.Range(pRange.Start, pRange.End - trimLen)
      : pRange
    target.Select()
    try {
      app.ActiveWindow?.ScrollIntoView?.(target, true)
    } catch {
      // Select() already scrolls in most WPS builds
    }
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
    const pRange = doc.Paragraphs.Item(idx + 1).Range
    const rawText = pRange.Text ?? ''
    const trimLen = trailingDelimiterLength(rawText)
    const cleanText = stripParagraphDelimiters(rawText)

    if (req.targetSpan) {
      const pos = cleanText.indexOf(req.targetSpan)
      if (pos >= 0) {
        return doc.Range(pRange.Start + pos, pRange.Start + pos + req.targetSpan.length)
      }
    }

    const safeEnd = Math.max(pRange.Start, pRange.End - trimLen)
    return doc.Range(pRange.Start, safeEnd)
  }

  applyEdit(req: WpsEditRequest): WpsEditResult {
    const { app, doc } = this.requireDoc()
    const prevTrack = doc.TrackRevisions
    const prevUser = app.UserName
    const author = req.authorName?.trim()

    try {
      const targetRange = this.resolveTargetRange(doc, app, req)
      if (author) {
        try {
          app.UserName = author
        } catch {
          // Read-only in some restricted builds
        }
      }

      if (req.action === 'comment-only') {
        doc.Comments.Add(targetRange, req.reason?.trim() || req.suggestedText)
        return { applied: true, message: '已写入 WPS 原生批注' }
      }

      if (req.action === 'track-changes') {
        doc.TrackRevisions = true
        const startPos = targetRange.Start
        targetRange.Text = req.suggestedText
        if (req.reason?.trim()) {
          const commentRange = doc.Range(startPos, startPos + req.suggestedText.length)
          doc.Comments.Add(commentRange, req.reason.trim())
        }
        return { applied: true, message: `已写入 WPS 原生修订${req.reason?.trim() ? '与批注' : ''}` }
      }

      // Direct replace without TrackRevisions
      doc.TrackRevisions = false
      targetRange.Text = req.suggestedText
      return { applied: true, message: '已直接替换正文内容' }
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
          const footer = doc.Sections?.Item(1).Footers?.Item(1)
          const existing = footer?.PageNumbers?.Count ?? 0
          if (existing === 0 && footer?.PageNumbers?.Add) {
            // 1 = wdAlignPageNumberCenter
            footer.PageNumbers.Add(1, true)
            footerInserted = true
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
          doc.Range(p.Range.Start, safeEnd).Text = normalized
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
