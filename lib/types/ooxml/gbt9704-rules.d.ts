import type { FormatTemplate, InspectResult, ParagraphRole } from '../shared/types.ts';
import { type DocxHandle } from './docx-io.ts';
export declare function classifyParagraphs(rawTexts: string[], template: FormatTemplate): ParagraphRole[];
export declare function inspectDocxHandle(handle: DocxHandle, filePath: string, template: FormatTemplate): Promise<InspectResult>;
export declare function inspectDocxBuffer(buffer: Uint8Array | Buffer, filePath: string, template?: FormatTemplate): Promise<InspectResult>;
/**
 * Extract a reusable custom FormatTemplate from an existing reference .docx file.
 */
export declare function extractTemplateFromDocx(buffer: Uint8Array | Buffer, templateName: string): Promise<FormatTemplate>;
