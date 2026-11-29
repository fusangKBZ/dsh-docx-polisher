import JSZip from 'jszip';
import type { Document as XmlDocument, Element as XmlElement, Node as XmlNode } from '@xmldom/xmldom';
export type { XmlDocument, XmlElement, XmlNode };
export declare const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
export declare const R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
export declare const PKG_RELS_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
export declare const CONTENT_TYPES_NS = "http://schemas.openxmlformats.org/package/2006/content-types";
export declare const XML_NS = "http://www.w3.org/XML/1998/namespace";
export declare const COMMENTS_REL_TYPE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments";
export declare const COMMENTS_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml";
export declare const FOOTER_REL_TYPE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer";
export declare const FOOTER_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml";
export declare function mmToTwips(mm: number): number;
export declare function twipsToMm(twips: number): number;
export declare function ptToHalfPoints(pt: number): number;
export declare function halfPointsToPt(hp: number): number;
export declare function ptToTwips(pt: number): number;
export declare function twipsToPt(twips: number): number;
export interface StyleDefaults {
    zhFont?: string;
    enFont?: string;
    fontSizePt?: number;
    bold?: boolean;
    lineRule?: string;
    linePt?: number;
    lineMultiple?: number;
    firstLineChars?: number;
    firstLinePt?: number;
    align?: string;
}
export interface DocxHandle {
    zip: JSZip;
    documentXml: XmlDocument;
    stylesXml?: XmlDocument;
    commentsXml?: XmlDocument;
    contentTypesXml: XmlDocument;
    documentRelsXml: XmlDocument;
    defaultStyle: StyleDefaults;
    stylesById: Map<string, StyleDefaults>;
}
export declare function parseXml(xml: string): XmlDocument;
export declare function serializeXml(doc: XmlDocument): string;
export declare function isElement(node: XmlNode | null | undefined): node is XmlElement;
export declare function localNameOf(el: XmlElement): string;
export declare function directChildren(parent: XmlElement, localName?: string): XmlElement[];
export declare function firstDirectChild(parent: XmlElement, localName: string): XmlElement | undefined;
export declare function getWAttr(el: XmlElement | undefined, name: string): string | undefined;
export declare function setWAttr(el: XmlElement, name: string, value: string): void;
export declare function removeWAttr(el: XmlElement, name: string): void;
export declare function createWElement(doc: XmlDocument, localName: string): XmlElement;
/**
 * Insert or retrieve a direct child inside parent while respecting OOXML schema element order.
 */
export declare function ensureOrderedWChild(doc: XmlDocument, parent: XmlElement, localName: string, order: readonly string[]): XmlElement;
export declare const PPR_ORDER: readonly ["pStyle", "keepNext", "keepLines", "pageBreakBefore", "widowControl", "numPr", "suppressLineNumbers", "pBdr", "shd", "tabs", "suppressAutoHyphens", "kinsoku", "wordWrap", "overflowPunct", "topLinePunct", "autoSpaceDE", "autoSpaceDN", "bidi", "adjustRightInd", "snapToGrid", "spacing", "ind", "contextualSpacing", "mirrorIndents", "suppressOverlap", "jc", "textDirection", "textAlignment", "outlineLvl", "rPr", "sectPr", "pPrChange"];
export declare const RPR_ORDER: readonly ["rStyle", "rFonts", "b", "bCs", "i", "iCs", "caps", "smallCaps", "strike", "dstrike", "outline", "shadow", "emboss", "imprint", "noProof", "snapToGrid", "vanish", "webHidden", "color", "spacing", "w", "kern", "position", "sz", "szCs", "highlight", "u", "effect", "bdr", "shd", "fitText", "vertAlign", "rtl", "cs", "em", "lang", "eastAsianLayout", "specVanish", "rPrChange"];
export declare const SECTPR_ORDER: readonly ["headerReference", "footerReference", "footnotePr", "endnotePr", "type", "pgSz", "pgMar", "paperSrc", "pgBorders", "lnNumType", "pgNumType", "cols", "formProt", "vAlign", "noEndnote", "titlePg", "textDirection", "bidi", "rtlGutter", "docGrid", "printerSettings", "sectPrChange"];
export declare function loadDocx(data: Uint8Array | Buffer): Promise<DocxHandle>;
export declare function saveDocx(handle: DocxHandle): Promise<Uint8Array>;
export declare function getBodyElement(doc: XmlDocument): XmlElement;
export declare function getBodyParagraphs(doc: XmlDocument): XmlElement[];
export interface ExtractedParagraphRevision {
    originalText: string;
    revisedText: string;
    segments: Array<{
        kind: 'normal' | 'del' | 'ins';
        text: string;
        author?: string;
        date?: string;
    }>;
}
/**
 * Extract ordered Track Changes segments (<w:del>, <w:ins>, and normal runs)
 * so the UI can render Word-style inline revision marks and side-by-side comparison.
 */
export declare function extractParagraphRevision(pEl: XmlElement): ExtractedParagraphRevision;
/**
 * Extract visible text of a paragraph (ignores deleted text inside w:del).
 */
export declare function extractParagraphText(pEl: XmlElement): string;
/**
 * Read effective formatting for a paragraph (combining docDefaults, paragraph style, pPr, and dominant run rPr).
 */
export declare function readParagraphFormatting(pEl: XmlElement, handle: DocxHandle): StyleDefaults;
export declare function ensureContentTypeOverride(contentTypesXml: XmlDocument, partName: string, contentType: string): void;
export declare function ensureDocumentRel(relsXml: XmlDocument, type: string, target: string): string;
export declare function hasNonTextMediaInRun(rEl: XmlElement): boolean;
