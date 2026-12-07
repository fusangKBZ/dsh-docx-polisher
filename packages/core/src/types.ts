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
    /** Whether page numbers use duplex odd/even alignment (GB/T 9704: odd right -1ch, even left +1ch) */
    pageNumberDuplex?: boolean
    /** Font name for footer page numbers (GB/T 9704: 宋体) */
    pageNumberFont?: string
    /** Font size in pt for footer page numbers (GB/T 9704: 14pt / 四号) */
    pageNumberSizePt?: number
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
  /** True when OddAndEvenPagesHeaderFooter / evenAndOddHeaders is enabled */
  pageNumberDuplex?: boolean
  /** Detected footer page number font family */
  pageNumberFont?: string
  /** Detected footer page number font size in pt */
  pageNumberSizePt?: number
  /** True when multiple/duplicate page number fields or frames exist in the same footer */
  pageNumberDuplicate?: boolean
  /** Total detected page number items in the primary footer */
  pageNumberCount?: number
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

export type OptimizeMode = 'polish' | 'rewrite' | 'expand' | 'verify' | 'proofread' | 'typo' | 'custom'

export type BasicTextIssueKind = 'typo' | 'grammar' | 'punctuation' | 'duplication'

export type HeadingHierarchyLevel = 1 | 2 | 3 | 4 | 5
export type TitlePolishStyle = 'govdoc-verb' | 'parallel-concise' | 'ultra-brief' | 'custom'

export interface ExtractedTitleItem {
  id: string
  paragraphIndex: number
  level: HeadingHierarchyLevel
  levelLabel: string
  numberingPrefix: string
  /** Exact substring inside fullParagraphText to replace (includes numberingPrefix & lead-in delimiter) */
  headingSpan: string
  /** Pure heading wording without prefix and trailing punctuation */
  titleBody: string
  /** True when body prose follows on the same paragraph after this lead-in subheading */
  isInlineLeadIn: boolean
  fullParagraphText: string
  /** Subordinate prose or child-item context summary for semantic abstraction */
  contextSummary: string
}

export interface TitlePolishSuggestion {
  id: string
  itemId: string
  paragraphIndex: number
  level: HeadingHierarchyLevel
  levelLabel: string
  numberingPrefix: string
  isInlineLeadIn: boolean
  /** Exact targetSpan inside the paragraph */
  targetSpan: string
  originalHeading: string
  suggestedHeading: string
  reason: string
  dimensions?: string[]
}

export interface BasicTextIssue {
  id: string
  paragraphIndex: number
  kind: BasicTextIssueKind
  source: 'local' | 'ai'
  /** Exact wrong span inside originalText, if localized */
  targetSpan?: string
  /** Suggested replacement for targetSpan (when targetSpan is provided) */
  suggestedSpan?: string
  originalText: string
  suggestedText: string
  reason: string
  findings?: string[]
  commentOnly?: boolean
}

export interface ParagraphSuggestion {
  id: string
  paragraphIndex: number
  originalText: string
  /** Sub-string inside originalText when targeting a selection; if omitted, targets full paragraph */
  targetSpan?: string
  suggestedText: string
  mode: OptimizeMode
  /** Sub-category populated especially in 'typo' / basic proofreading mode */
  issueCategory?: BasicTextIssueKind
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

export interface SelectionParagraphMatch {
  paragraphIndex: number
  matchedSpan: string
  originalParagraph: string
}

export interface SelectionAiResponse {
  mode: OptimizeMode
  paragraphIndex: number
  /** Inclusive end paragraph index when selection spans multiple paragraphs */
  endParagraphIndex?: number
  /** Individual paragraph slices when selection spans one or more paragraphs */
  paragraphMatches?: SelectionParagraphMatch[]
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
