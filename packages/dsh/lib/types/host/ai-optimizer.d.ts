import { extractJsonObject, extractSuggestionsTolerant, locateSelectionParagraph, splitParagraphBatches, type FormatTemplate, type OptimizeMode, type ParagraphSuggestion, type ParsedParagraph, type SelectionAiResponse } from '@docx-polisher/core';
import type { HostContext } from './types.ts';
export { extractJsonObject, extractSuggestionsTolerant, locateSelectionParagraph, splitParagraphBatches, };
export interface ModelRoute {
    provider: string;
    model: string;
}
export declare function invokeHarnessLlm(ctx: HostContext, sessionId: string, system: string, user: string, maxTokens?: number): Promise<{
    text: string;
    route: ModelRoute;
}>;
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
