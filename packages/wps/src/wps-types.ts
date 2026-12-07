import type {
  DiagnosticCategory,
  DocumentSnapshot,
  FormatTemplate,
  OptimizeMode,
} from '@docx-polisher/core'

export type TaskPaneTabId = 'typo' | 'title-polish' | 'selection' | 'review' | 'format' | 'settings'

export interface RibbonCommandPayload {
  id: number
  tab: TaskPaneTabId
  action?: 'open' | 'selection-ai' | 'full-review' | 'typo-check' | 'title-polish' | 'inspect' | 'quick-fix'
  mode?: OptimizeMode
}

export interface WpsDocumentInfo {
  name: string
  fullName: string
  paragraphCount: number
  isMock: boolean
}

export interface WpsSelectionContext {
  text: string
  paragraphIndex?: number
  /** Inclusive end paragraph index when selection spans multiple paragraphs (0-based) */
  endParagraphIndex?: number
  /** All paragraphs spanned by a multi-paragraph selection (0-based indices) */
  selectedParagraphs?: Array<{ index: number; text: string }>
  /** Raw WPS Selection.Range.Start / End offsets */
  selectionStart?: number
  selectionEnd?: number
  /** Active document fullName/name when the selection was captured */
  documentFullName?: string
  contextBefore?: string
  contextAfter?: string
}

export interface WpsEditRequest {
  /** 'selection' targets active selection; 'paragraph' targets paragraphIndex (+ optional targetSpan) */
  target: 'selection' | 'paragraph'
  paragraphIndex?: number
  /** Inclusive end paragraph index when applying a multi-paragraph selection edit */
  endParagraphIndex?: number
  /** Per-paragraph matched spans for safe reverse-order minimal diff across multiple paragraphs */
  paragraphMatches?: Array<{ paragraphIndex: number; matchedSpan: string; originalParagraph?: string }>
  /** Captured WPS Selection.Range offsets for fallback range anchoring */
  selectionStart?: number
  selectionEnd?: number
  targetSpan?: string
  originalText?: string
  suggestedText: string
  reason?: string
  action: 'track-changes' | 'comment-only' | 'replace'
  authorName?: string
}

export interface WpsEditResult {
  applied: boolean
  message: string
}

export interface WpsFormatApplyOptions {
  categories?: DiagnosticCategory[]
  addFormatComments?: boolean
  authorName?: string
}

export interface WpsFormatApplyResult {
  pageUpdated: boolean
  paragraphsUpdated: number
  textsNormalized: number
  footerInserted: boolean
  commentsAdded: number
}

export interface WpsDocumentBridge {
  readonly isRealWps: boolean
  getDocumentInfo(): WpsDocumentInfo
  getSelection(): WpsSelectionContext
  readSnapshot(template: FormatTemplate): DocumentSnapshot
  navigateToParagraph(paragraphIndex: number, targetText?: string): void
  applyEdit(req: WpsEditRequest): WpsEditResult
  applyFormatTemplate(template: FormatTemplate, options?: WpsFormatApplyOptions): WpsFormatApplyResult
}

export const RIBBON_CMD_STORAGE_KEY = 'docx_polisher_wps_ribbon_cmd_v1'
