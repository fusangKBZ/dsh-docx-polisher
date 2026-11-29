import type { DiagnosticCategory, FormatTemplate, InspectResult } from '../shared/types.ts';
export interface ContentSuggestionEdit {
    paragraphIndex: number;
    targetSpan?: string;
    originalText: string;
    suggestedText: string;
    reason?: string;
    action: 'track-changes' | 'comment-only' | 'replace';
}
export interface FixAndEditOptions {
    template: FormatTemplate;
    applyFormatFixes: boolean;
    fixCategories?: DiagnosticCategory[];
    suggestions?: ContentSuggestionEdit[];
    outputMode: 'track-changes' | 'clean';
    addFormatComments?: boolean;
    authorName?: string;
    outputFilePathForReport: string;
}
export interface FixAndEditResult {
    buffer: Uint8Array;
    formatFixesApplied: number;
    contentEditsApplied: number;
    commentsAdded: number;
    inspectAfter: InspectResult;
}
export declare function convertChineseDateToArabic(text: string): string;
export declare function applyDocxFixesAndEdits(buffer: Uint8Array | Buffer, options: FixAndEditOptions): Promise<FixAndEditResult>;
