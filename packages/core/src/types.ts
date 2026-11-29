/**
 * Shared contracts between Host (Node.js), OOXML engine, and BetterSidebar Client.
 * Must stay strictly free of Node.js or DOM runtime imports.
 */

export type PaperSizeId = 'A4' | 'B5' | 'Letter'
export type LineSpacingRule = 'exact' | 'multiple'
export type ParagraphAlignment = 'both' | 'left' | 'center' | 'right'
export type PageNumberStyle = 'gbt' | 'center' | 'none'

export interface HeadingLevelRule {
  level: 0 | 1 | 2 | 3 | 4
  label: string
  /** Display hint such as '一、二、' or '1.1' */
  numberingHint: string
  /** Regex string (without slashes) matching this heading's prefix, empty for doc title (level 0) */
  pattern: string
  zhFont: string
  enFont: string
  fontSizePt: number
  bold: boolean
  align: ParagraphAlignment
  firstLineChars: number
  spaceBeforePt?: number
  spaceAfterPt?: number
  forbidTrailingPunctuation: boolean
}

export interface FormatTemplate {
  id: string
  name: string
  badge: string
  description: string
  builtin: boolean
  category: 'govdoc' | 'academic' | 'business' | 'custom'
  page: {
    paperSize: PaperSizeId
    marginTopMm: number
    marginBottomMm: number
    marginLeftMm: number
    marginRightMm: number
    toleranceMm: number
    enableDocGrid: boolean
    gridLinesPerPage: number
    gridCharsPerLine: number
    pageNumberStyle: PageNumberStyle
  }
  body: {
    zhFont: string
    enFont: string
    fontSizePt: number
    lineRule: LineSpacingRule
    /** Exact points (e.g. 28) when lineRule === 'exact', or multiplier (e.g. 1.5) when 'multiple' */
    lineValue: number
    firstLineChars: number
    align: ParagraphAlignment
    spaceBeforePt: number
    spaceAfterPt: number
  }
  salutation: {
    enabled: boolean
    zhFont: string
    fontSizePt: number
    requireFullWidthColon: boolean
    firstLineChars: number
  }
  headings: HeadingLevelRule[]
  rules: {
    fixFullWidthPunctuation: boolean
    cleanManualIndentSpaces: boolean
    removeExcessBlankParagraphs: boolean
    normalizeArabicDate: boolean
    checkRedLineHeader: boolean
    autoInsertPageNumbers: boolean
  }
  output: {
    defaultMode: 'track-changes' | 'clean'
    addFormatComments: boolean
    authorName: string
  }
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info'
export type DiagnosticCategory =
  | 'page'
  | 'title'
  | 'salutation'
  | 'heading'
  | 'body'
  | 'punctuation'
  | 'spacing'
  | 'date'
  | 'page-number'
  | 'table'

export interface DiagnosticItem {
  id: string
  category: DiagnosticCategory
  severity: DiagnosticSeverity
  ruleCode: string
  title: string
  message: string
  suggestion: string
  /** 0-based paragraph index in document.xml body, or undefined for page-level diagnostics */
  paragraphIndex?: number
  excerpt?: string
  autoFixable: boolean
}

export type ParagraphRole =
  | 'title'
  | 'salutation'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'heading4'
  | 'body'
  | 'date'
  | 'signature'
  | 'attachment'
  | 'blank'

export interface ParagraphRevisionSegment {
  kind: 'normal' | 'del' | 'ins'
  text: string
  author?: string
  date?: string
}

export interface ParsedParagraph {
  index: number
  text: string
  /** Full text before tracked changes (includes w:del, excludes w:ins) */
  originalText: string
  /** Full text after accepting tracked changes (excludes w:del, includes w:ins) */
  revisedText: string
  /** Ordered runs preserving Track Changes (<w:del>/<w:ins>) for Word-like revision view */
  segments: ParagraphRevisionSegment[]
  role: ParagraphRole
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
  hasTrackedChanges?: boolean
  commentIds?: string[]
}

export interface PageSetupInfo {
  widthMm?: number
  heightMm?: number
  marginTopMm?: number
  marginBottomMm?: number
  marginLeftMm?: number
  marginRightMm?: number
  hasFooterPageNumber: boolean
}

export interface DocxCommentRecord {
  id: string
  author: string
  date?: string
  text: string
  paragraphIndex?: number
}

export interface InspectResult {
  filePath: string
  templateId: string
  templateName: string
  score: number
  page: PageSetupInfo
  paragraphs: ParsedParagraph[]
  comments: DocxCommentRecord[]
  diagnostics: DiagnosticItem[]
  summary: {
    totalParagraphs: number
    errorCount: number
    warningCount: number
    infoCount: number
    autoFixableCount: number
  }
}

export type OptimizeMode = 'polish' | 'verify' | 'proofread' | 'custom'

export interface ParagraphSuggestion {
  id: string
  paragraphIndex: number
  originalText: string
  /** Sub-string inside originalText when targeting a selection; if omitted, targets full paragraph */
  targetSpan?: string
  suggestedText: string
  mode: OptimizeMode
  reason: string
  /** Extra verification findings / risk notes (especially for 'verify' mode) */
  findings?: string[]
  /** If true, comment-only (do not rewrite body text by default) */
  commentOnly?: boolean
}

export interface SelectionAiRequest {
  sessionId: string
  cwd?: string
  path: string
  templateId?: string
  mode: OptimizeMode
  selectedText: string
  paragraphIndex?: number
  contextBefore?: string
  contextAfter?: string
  customInstruction?: string
}

export interface SelectionAiResponse {
  mode: OptimizeMode
  paragraphIndex: number
  matchedSpan: string
  originalParagraph: string
  suggestedText: string
  reason: string
  findings: string[]
  provider?: string
  model?: string
}

export interface ApplyChangesRequest {
  sessionId: string
  cwd?: string
  /** Source file (or existing working copy) */
  sourcePath: string
  /** Optional explicit output path; defaults to sibling *_optimized.docx */
  outputPath?: string
  templateId?: string
  templateOverride?: FormatTemplate
  /** Whether to run format fixer rules */
  applyFormatFixes: boolean
  /** Optional subset of diagnostic categories to fix */
  fixCategories?: DiagnosticCategory[]
  /** Content suggestions to apply */
  suggestions?: Array<{
    paragraphIndex: number
    targetSpan?: string
    originalText: string
    suggestedText: string
    reason?: string
    action: 'track-changes' | 'comment-only' | 'replace'
  }>
  outputMode: 'track-changes' | 'clean'
  addFormatComments?: boolean
  authorName?: string
}

export interface ApplyChangesResponse {
  outputPath: string
  formatFixesApplied: number
  contentEditsApplied: number
  commentsAdded: number
  inspectAfter: InspectResult
}

/**
 * Host-agnostic LLM invocation contract (implemented by DSH Host LLM or OpenAI-compatible HTTP transport).
 */
export interface LlmInvokeRequest {
  system: string
  user: string
  maxTokens?: number
  signal?: AbortSignal
}

export interface LlmInvokeResult {
  text: string
  provider?: string
  model?: string
}

export type LlmInvoker = (req: LlmInvokeRequest) => Promise<LlmInvokeResult>

/**
 * Storage-agnostic template persistence contract (Node fs for DSH, localStorage for WPS).
 */
export interface TemplateStoreData {
  activeTemplateId: string
  /** User-saved custom templates and overrides for built-in templates */
  templates: Record<string, FormatTemplate>
}

export interface TemplateStorageAdapter {
  load(): Promise<Partial<TemplateStoreData> | null>
  save(data: TemplateStoreData): Promise<void>
}

/**
 * Pure in-memory document snapshot used by both OOXML inspection and live WPS inspection.
 */
export interface DocumentSnapshot {
  filePath: string
  page: PageSetupInfo
  paragraphs: ParsedParagraph[]
  comments?: DocxCommentRecord[]
}
