import type { TemplateStore } from './template-store.ts';
import type { HostContext } from './types.ts';
export declare function defaultOptimizedPathOf(sourcePath: string): string;
export declare function registerDocxPolisherTools(ctx: HostContext, templateStore: TemplateStore, resolveCwd: (sessionId: string) => Promise<string>): Promise<() => void>;
