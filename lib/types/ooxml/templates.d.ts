import type { FormatTemplate, PaperSizeId } from '../shared/types.ts';
export declare const PAPER_DIMENSIONS_MM: Record<PaperSizeId, {
    widthMm: number;
    heightMm: number;
}>;
/**
 * Built-in GB/T 9704-2012 (党政机关公文格式) template.
 */
export declare const GBT9704_TEMPLATE: FormatTemplate;
/**
 * Built-in Academic Thesis / Paper template.
 */
export declare const ACADEMIC_TEMPLATE: FormatTemplate;
/**
 * Built-in Business Report / Proposal template.
 */
export declare const BUSINESS_TEMPLATE: FormatTemplate;
export declare const BUILTIN_TEMPLATES: readonly FormatTemplate[];
export declare function cloneTemplate(template: FormatTemplate): FormatTemplate;
export declare function findBuiltinTemplate(id?: string): FormatTemplate;
export declare function fontsMatch(actual: string | undefined, expected: string): boolean;
