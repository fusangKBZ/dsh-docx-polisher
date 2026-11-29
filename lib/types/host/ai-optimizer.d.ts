import type { FormatTemplate, OptimizeMode, ParagraphSuggestion, ParsedParagraph, SelectionAiResponse } from '../shared/types.ts';
import type { HostContext } from './types.ts';
export interface ModelRoute {
    provider: string;
    model: string;
}
export declare function invokeHarnessLlm(ctx: HostContext, sessionId: string, system: string, user: string, maxTokens?: number): Promise<{
    text: string;
    route: ModelRoute;
}>;
export declare function extractJsonObject<T>(raw: string): T;
export interface RawSuggestionItem {
    paragraphIndex?: unknown;
    suggestedText?: unknown;
    reason?: unknown;
    findings?: unknown;
    commentOnly?: unknown;
}
/**
 * Tolerantly parse `{ "suggestions": [...] }` even when the LLM output is truncated
 * mid-array or has a malformed tail element. Recovers every complete object in the array.
 */
export declare function extractSuggestionsTolerant(raw: string): RawSuggestionItem[];
export declare function locateSelectionParagraph(paragraphs: readonly ParsedParagraph[], selectedText: string, hintParagraphIndex?: number, contextBefore?: string, contextAfter?: string): {
    paragraphIndex: number;
    matchedSpan: string;
    originalParagraph: string;
};
export declare function runSelectionAi(ctx: HostContext, params: {
    sessionId: string;
    paragraphs: readonly ParsedParagraph[];
    template: FormatTemplate;
    mode: OptimizeMode;
    selectedText: string;
    paragraphIndex?: number;
    contextBefore?: string;
    contextAfter?: string;
    customInstruction?: string;
}): Promise<SelectionAiResponse>;
/**
 * Split all target paragraphs into balanced chunks (both paragraph count and character count bounded)
 * without truncating long documents.
 */
export declare function splitParagraphBatches(paragraphs: readonly ParsedParagraph[], maxPerBatch?: number, maxCharsPerBatch?: number): ParsedParagraph[][];
export declare function runDocumentAiOptimize(ctx: HostContext, params: {
    sessionId: string;
    paragraphs: readonly ParsedParagraph[];
    template: FormatTemplate;
    mode: OptimizeMode;
    customInstruction?: string;
}): Promise<{
    suggestions: ParagraphSuggestion[];
    provider: string;
    model: string;
    analyzedParagraphs: number;
    batchCount: number;
}>;
