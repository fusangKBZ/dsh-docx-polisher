import type { FormatTemplate } from '../shared/types.ts';
export interface TemplateStoreData {
    activeTemplateId: string;
    /** User-saved custom templates and overrides for built-in templates */
    templates: Record<string, FormatTemplate>;
}
export declare class TemplateStore {
    private readonly filePath;
    private readonly legacyFilePath;
    private cache;
    constructor(homeDir?: string);
    private loadRaw;
    private persist;
    list(): Promise<{
        activeTemplateId: string;
        templates: FormatTemplate[];
    }>;
    get(id?: string): Promise<FormatTemplate>;
    save(template: FormatTemplate): Promise<FormatTemplate>;
    resetBuiltin(id: string): Promise<FormatTemplate>;
    remove(id: string): Promise<void>;
    setActive(id: string): Promise<string>;
}
