import { type DocxHandle, type XmlElement } from './docx-io.ts';
export interface TrackChangeOptions {
    author: string;
    dateIso?: string;
    comment?: string;
}
/**
 * Append a comment entry to word/comments.xml and return its numeric id.
 */
export declare function registerCommentEntry(handle: DocxHandle, commentText: string, author: string, dateIso: string): number;
/**
 * Add a comment to an entire paragraph (or a specific substring span inside it) without altering text.
 */
export declare function addParagraphComment(handle: DocxHandle, pEl: XmlElement, commentText: string, options: {
    author: string;
    dateIso?: string;
    targetSpan?: string;
}): number;
/**
 * Apply text replacement to a paragraph either as OOXML Track Changes (<w:del>/<w:ins>) or clean replacement.
 * Supports targeting either the whole paragraph or a substring `targetSpan`.
 * Preserves per-run formatting (<w:rPr>, e.g., bold lead-in phrases followed by normal body text).
 */
export declare function applyParagraphTextEdit(handle: DocxHandle, pEl: XmlElement, params: {
    targetSpan?: string;
    newText: string;
    mode: 'track-changes' | 'clean';
    author: string;
    dateIso?: string;
    comment?: string;
}): {
    changed: boolean;
    commentId?: number;
};
/**
 * Produce an in-memory .docx representing the clean ORIGINAL document before any
 * Track Changes (<w:ins> removed, <w:del> unwrapped with <w:delText> converted back to <w:t>),
 * preserving 100% of authentic Word fonts, styles, tables, images and layout.
 */
export declare function revertTrackedChangesToOriginalBuffer(buffer: Uint8Array | Buffer): Promise<Uint8Array>;
