export type * from './types.ts'

// Templates & presets
export {
  ACADEMIC_TEMPLATE,
  BUILTIN_TEMPLATES,
  BUSINESS_TEMPLATE,
  cloneTemplate,
  findBuiltinTemplate,
  fontsMatch,
  GBT9704_TEMPLATE,
  PAPER_DIMENSIONS_MM,
} from './ooxml/templates.ts'

// Host-agnostic document snapshot inspector & text normalization
export {
  ARABIC_DATE_RE,
  ATTACHMENT_RE,
  BAD_LEVEL2_RE,
  BAD_LEVEL3_RE,
  BAD_LEVEL4_RE,
  CHINESE_DATE_RE,
  classifyParagraphs,
  convertChineseDateToArabic,
  fixCjkPunctuation,
  getHeadingRule,
  HALF_WIDTH_CJK_PUNCT_RE,
  inspectDocumentSnapshot,
  MANUAL_INDENT_RE,
  normalizeParagraphTextForTemplate,
} from './inspect/snapshot-inspector.ts'
export {
  checkBasicTextIssues,
  type BasicTextCheckResult,
} from './inspect/basic-text-checker.ts'
export {
  computeMinimalDiffHunks,
  type MinimalDiffHunk,
} from './inspect/minimal-diff.ts'
export { extractNumberedTitles } from './inspect/heading-hierarchy.ts'

// OOXML engine
export {
  extractParagraphRevision,
  extractParagraphText,
  loadDocx,
  mmToTwips,
  ptToHalfPoints,
  ptToTwips,
  saveDocx,
  twipsToMm,
  type DocxHandle,
} from './ooxml/docx-io.ts'
export {
  extractTemplateFromDocx,
  inspectDocxBuffer,
  inspectDocxHandle,
} from './ooxml/gbt9704-rules.ts'
export {
  applyDocxFixesAndEdits,
  type ContentSuggestionEdit,
  type FixAndEditOptions,
  type FixAndEditResult,
} from './ooxml/gbt9704-fixer.ts'
export {
  addParagraphComment,
  applyParagraphTextEdit,
  revertTrackedChangesToOriginalBuffer,
  type TrackChangeOptions,
} from './ooxml/track-changes.ts'

// AI engine & OpenAI-compatible transport
export {
  extractJsonObject,
  extractSuggestionsTolerant,
  locateSelectionParagraph,
  runDocumentAiOptimizeWithInvoker,
  runSelectionAiWithInvoker,
  runTitlePolishWithInvoker,
  splitParagraphBatches,
  styleGuideForTemplate,
  unescapeLiteralNewlines,
  type DocumentAiOptimizeEngineParams,
  type DocumentAiOptimizeResult,
  type LocatedSelection,
  type LocateSelectionOptions,
  type RawSuggestionItem,
  type SelectionAiEngineParams,
  type TitlePolishEngineParams,
  type TitlePolishEngineResult,
} from './ai/engine.ts'
export {
  createOpenAiLlmInvoker,
  normalizeChatCompletionsUrl,
  OPENAI_PROVIDER_PRESETS,
  testOpenAiConnection,
  type OpenAiProviderPreset,
  type OpenAiTransportConfig,
} from './ai/openai-transport.ts'

// Storage-agnostic template registry
export { TemplateRegistry } from './templates/registry.ts'
