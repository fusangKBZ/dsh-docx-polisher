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
  type ParsedParagraph,
} from '@docx-polisher/core'
import type {
  WpsDocumentBridge,
  WpsDocumentInfo,
  WpsEditRequest,
  WpsEditResult,
  WpsFormatApplyOptions,
  WpsFormatApplyResult,
  WpsSelectionContext,
} from './wps-types.ts'

interface MockParagraph {
  text: string
  zhFont: string
  enFont: string
  fontSizePt: number
  bold: boolean
  align: string
  lineRule: string
  linePt?: number
  lineMultiple?: number
  firstLineChars: number
  hasTrackedChanges: boolean
}

function createInitialMockParagraphs(): MockParagraph[] {
  return [
    {
      text: '关于进一步加强机关公文质量与规范化管理的通知。',
      zhFont: '宋体',
      enFont: 'Times New Roman',
      fontSizePt: 16,
      bold: true,
      align: 'left',
      lineRule: 'multiple',
      lineMultiple: 1.5,
      firstLineChars: 0,
      hasTrackedChanges: false,
    },
    {
      text: '各科室、直属单位:',
      zhFont: '宋体',
      enFont: 'Times New Roman',
      fontSizePt: 14,
      bold: false,
      align: 'left',
      lineRule: 'multiple',
      lineMultiple: 1.5,
      firstLineChars: 2,
      hasTrackedChanges: false,
    },
    {
      text: '    为了切实把咱们的公文写好,避免出现格式乱七八糟、错别字连篇的情况,现就有关事项通知如下(请大家认真看)!',
      zhFont: '宋体',
      enFont: 'Times New Roman',
      fontSizePt: 12,
      bold: false,
      align: 'left',
      lineRule: 'multiple',
      lineMultiple: 1.15,
      firstLineChars: 0,
      hasTrackedChanges: false,
    },
    {
      text: '一、严把公文格式规范关。',
      zhFont: '宋体',
      enFont: 'Times New Roman',
      fontSizePt: 14,
      bold: true,
      align: 'left',
      lineRule: 'multiple',
      lineMultiple: 1.5,
      firstLineChars: 2,
      hasTrackedChanges: false,
    },
    {
      text: '(一)严格落实国家标准要求',
      zhFont: '宋体',
      enFont: 'Times New Roman',
      fontSizePt: 14,
      bold: false,
      align: 'left',
      lineRule: 'multiple',
      lineMultiple: 1.5,
      firstLineChars: 2,
      hasTrackedChanges: false,
    },
    {
      text: '1、各单位拟制公文时,必须统一按照GB/T 9704版心和字体字号规范执行,不得随意修改行距和页边距。',
      zhFont: '宋体',
      enFont: 'Times New Roman',
      fontSizePt: 12,
      bold: false,
      align: 'left',
      lineRule: 'multiple',
      lineMultiple: 1.15,
      firstLineChars: 0,
      hasTrackedChanges: false,
    },
    {
      text: '办公室',
      zhFont: '仿宋_GB2312',
      enFont: 'Times New Roman',
      fontSizePt: 16,
      bold: false,
      align: 'right',
      lineRule: 'exact',
      linePt: 28,
      firstLineChars: 0,
      hasTrackedChanges: false,
    },
    {
      text: '二〇二六年十一月二十九日',
      zhFont: '仿宋_GB2312',
      enFont: 'Times New Roman',
      fontSizePt: 16,
      bold: false,
      align: 'right',
      lineRule: 'exact',
      linePt: 28,
      firstLineChars: 0,
      hasTrackedChanges: false,
    },
  ]
}

export class MockWpsDocumentBridge implements WpsDocumentBridge {
  readonly isRealWps = false
  private page: PageSetupInfo = {
    widthMm: 210,
    heightMm: 297,
    marginTopMm: 25.4,
    marginBottomMm: 25.4,
    marginLeftMm: 31.8,
    marginRightMm: 31.8,
    hasFooterPageNumber: false,
  }
  private paragraphs: MockParagraph[] = createInitialMockParagraphs()
  private comments: DocxCommentRecord[] = []
  private selectedParagraphIndex = 2
  private selectedText = '为了切实把咱们的公文写好,避免出现格式乱七八糟、错别字连篇的情况'
  public lastNavigatedParagraph = -1

  setMockSelection(paragraphIndex: number, text?: string): void {
    const clamped = Math.max(0, Math.min(this.paragraphs.length - 1, paragraphIndex))
    this.selectedParagraphIndex = clamped
    this.selectedText = text ?? this.paragraphs[clamped]?.text ?? ''
  }

  getDocumentInfo(): WpsDocumentInfo {
    return {
      name: '示例公文_浏览器预览模式.docx',
      fullName: 'mock://示例公文_浏览器预览模式.docx',
      paragraphCount: this.paragraphs.length,
      isMock: true,
    }
  }

  getSelection(): WpsSelectionContext {
    const para = this.paragraphs[this.selectedParagraphIndex]
    const text = this.selectedText || para?.text || ''
    return {
      text,
      paragraphIndex: this.selectedParagraphIndex,
      endParagraphIndex: this.selectedParagraphIndex,
      selectedParagraphs: para ? [{ index: this.selectedParagraphIndex, text: para.text }] : [],
      documentFullName: this.getDocumentInfo().fullName,
      contextBefore: this.paragraphs[this.selectedParagraphIndex - 1]?.text ?? '',
      contextAfter: this.paragraphs[this.selectedParagraphIndex + 1]?.text ?? '',
    }
  }

  readSnapshot(template: FormatTemplate): DocumentSnapshot {
    const roles = classifyParagraphs(this.paragraphs.map(p => p.text), template)
    const parsed: ParsedParagraph[] = this.paragraphs.map((p, idx) => ({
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
      hasTrackedChanges: p.hasTrackedChanges,
      commentIds: this.comments.filter(c => c.paragraphIndex === idx).map(c => c.id),
    }))
    return {
      filePath: this.getDocumentInfo().fullName,
      page: { ...this.page },
      paragraphs: parsed,
      comments: [...this.comments],
    }
  }

  navigateToParagraph(paragraphIndex: number, _targetText?: string): void {
    this.lastNavigatedParagraph = paragraphIndex
    this.selectedParagraphIndex = Math.max(0, Math.min(this.paragraphs.length - 1, paragraphIndex))
  }

  applyEdit(req: WpsEditRequest): WpsEditResult {
    if (req.paragraphMatches && req.paragraphMatches.length > 1) {
      const lines = req.suggestedText.replace(/\r\n/g, '\n').split('\n')
      const nonEmptyLines = lines.filter(l => l.trim().length > 0)
      const mapped = lines.length === req.paragraphMatches.length ? lines : nonEmptyLines
      if (req.action === 'comment-only') {
        this.comments.push({
          id: `c-${this.comments.length + 1}`,
          author: req.authorName || 'WPS公文助手',
          date: new Date().toISOString(),
          text: req.reason || req.suggestedText,
          paragraphIndex: req.paragraphMatches[0]!.paragraphIndex,
        })
        return { applied: true, message: `已对跨段选区添加批注（Mock 预览模式）` }
      }
      req.paragraphMatches.forEach((m, i) => {
        const p = this.paragraphs[m.paragraphIndex]
        if (!p) return
        const nextSeg = mapped[i] ?? ''
        p.text = m.matchedSpan && p.text.includes(m.matchedSpan) ? p.text.replace(m.matchedSpan, nextSeg) : nextSeg
        if (req.action === 'track-changes') p.hasTrackedChanges = true
      })
      if (req.action === 'track-changes' && req.reason) {
        this.comments.push({
          id: `c-${this.comments.length + 1}`,
          author: req.authorName || 'WPS公文助手',
          date: new Date().toISOString(),
          text: req.reason,
          paragraphIndex: req.paragraphMatches[0]!.paragraphIndex,
        })
      }
      return { applied: true, message: `已跨 ${req.paragraphMatches.length} 段应用修改（Mock 预览模式）` }
    }

    const idx = req.target === 'paragraph' && req.paragraphIndex !== undefined
      ? req.paragraphIndex
      : this.selectedParagraphIndex
    const para = this.paragraphs[idx]
    if (!para) {
      return { applied: false, message: `未找到第 ${idx + 1} 段` }
    }

    if (req.action === 'comment-only') {
      this.comments.push({
        id: `c-${this.comments.length + 1}`,
        author: req.authorName || 'WPS公文助手',
        date: new Date().toISOString(),
        text: req.reason || req.suggestedText,
        paragraphIndex: idx,
      })
      return { applied: true, message: `已在第 ${idx + 1} 段添加批注（Mock 预览模式）` }
    }

    if (req.targetSpan && para.text.includes(req.targetSpan)) {
      para.text = para.text.replace(req.targetSpan, req.suggestedText)
    } else if (req.target === 'selection' && this.selectedText && para.text.includes(this.selectedText)) {
      para.text = para.text.replace(this.selectedText, req.suggestedText)
      this.selectedText = req.suggestedText
    } else {
      para.text = req.suggestedText
    }

    if (req.action === 'track-changes') {
      para.hasTrackedChanges = true
      if (req.reason) {
        this.comments.push({
          id: `c-${this.comments.length + 1}`,
          author: req.authorName || 'WPS公文助手',
          date: new Date().toISOString(),
          text: req.reason,
          paragraphIndex: idx,
        })
      }
      return { applied: true, message: `已对第 ${idx + 1} 段写入修订${req.reason ? '与批注' : ''}（Mock 预览模式）` }
    }

    return { applied: true, message: `已直接替换第 ${idx + 1} 段文本（Mock 预览模式）` }
  }

  applyFormatTemplate(
    template: FormatTemplate,
    options?: WpsFormatApplyOptions,
  ): WpsFormatApplyResult {
    const allowed = options?.categories ? new Set<DiagnosticCategory>(options.categories) : undefined
    const allow = (cat: DiagnosticCategory): boolean => !allowed || allowed.has(cat)

    let pageUpdated = false
    let footerInserted = false
    let paragraphsUpdated = 0
    let textsNormalized = 0
    let commentsAdded = 0

    if (allow('page')) {
      const dim = PAPER_DIMENSIONS_MM[template.page.paperSize]
      this.page.widthMm = dim.widthMm
      this.page.heightMm = dim.heightMm
      this.page.marginTopMm = template.page.marginTopMm
      this.page.marginBottomMm = template.page.marginBottomMm
      this.page.marginLeftMm = template.page.marginLeftMm
      this.page.marginRightMm = template.page.marginRightMm
      pageUpdated = true
    }

    if (allow('page-number') && template.page.pageNumberStyle !== 'none') {
      const isGbt = template.page.pageNumberStyle === 'gbt'
      this.page.hasFooterPageNumber = true
      this.page.pageNumberDuplex = template.page.pageNumberDuplex ?? isGbt
      this.page.pageNumberFont = template.page.pageNumberFont ?? (isGbt ? '宋体' : template.body.enFont)
      this.page.pageNumberSizePt = template.page.pageNumberSizePt ?? (isGbt ? 14 : 10.5)
      this.page.pageNumberDuplicate = false
      this.page.pageNumberCount = 1
      footerInserted = true
    }

    const roles = classifyParagraphs(this.paragraphs.map(p => p.text), template)
    this.paragraphs.forEach((p, idx) => {
      const role = roles[idx] ?? 'body'
      if (role === 'blank') return

      const normalized = normalizeParagraphTextForTemplate(p.text, role, template, {
        fixSpacing: allow('spacing'),
        fixPunctuation: allow('punctuation'),
        fixDate: allow('date'),
        fixHeading: allow('heading'),
        fixTitle: allow('title'),
        fixSalutation: allow('salutation'),
      })
      if (normalized !== p.text) {
        p.text = normalized
        textsNormalized++
      }

      if (role === 'title' && allow('title')) {
        const r = getHeadingRule(template, 0)
        if (r) {
          p.zhFont = r.zhFont
          p.enFont = r.enFont
          p.fontSizePt = r.fontSizePt
          p.bold = r.bold
          p.align = r.align
          p.firstLineChars = r.firstLineChars
          paragraphsUpdated++
        }
      } else if (role === 'salutation' && allow('salutation') && template.salutation.enabled) {
        p.zhFont = template.salutation.zhFont
        p.fontSizePt = template.salutation.fontSizePt
        p.align = 'left'
        p.firstLineChars = template.salutation.firstLineChars
        paragraphsUpdated++
      } else if (
        (role === 'heading1' || role === 'heading2' || role === 'heading3' || role === 'heading4') &&
        allow('heading')
      ) {
        const level = Number(role.slice('heading'.length)) as 1 | 2 | 3 | 4
        const r = getHeadingRule(template, level)
        if (r) {
          p.zhFont = r.zhFont
          p.enFont = r.enFont
          p.fontSizePt = r.fontSizePt
          p.bold = r.bold
          p.align = r.align
          p.firstLineChars = r.firstLineChars
          paragraphsUpdated++
        }
      } else if (role === 'body' && allow('body')) {
        p.zhFont = template.body.zhFont
        p.enFont = template.body.enFont
        p.fontSizePt = template.body.fontSizePt
        p.bold = false
        p.align = template.body.align
        p.firstLineChars = template.body.firstLineChars
        p.lineRule = template.body.lineRule
        if (template.body.lineRule === 'exact') {
          p.linePt = template.body.lineValue
          p.lineMultiple = undefined
        } else {
          p.lineMultiple = template.body.lineValue
          p.linePt = undefined
        }
        paragraphsUpdated++
      }
    })

    if (options?.addFormatComments) {
      this.comments.push({
        id: `c-${this.comments.length + 1}`,
        author: options.authorName || template.output.authorName || 'WPS公文助手',
        date: new Date().toISOString(),
        text: `已按「${template.name}」执行一键规范排版（更新 ${paragraphsUpdated} 段）`,
        paragraphIndex: 0,
      })
      commentsAdded = 1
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
