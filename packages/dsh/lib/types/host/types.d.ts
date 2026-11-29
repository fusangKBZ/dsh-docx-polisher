import type { Context as CordisContext } from '@deepseek-ai/cordis';
export interface HostHttpRequest {
    url?: string;
    method?: string;
    headers: Record<string, string | string[] | undefined>;
    [Symbol.asyncIterator](): AsyncIterator<string | Uint8Array>;
}
export interface HostHttpResponse {
    statusCode: number;
    headersSent?: boolean;
    writeHead(status: number, headers?: Record<string, string>): void;
    write(chunk: string | Uint8Array): boolean;
    end(body?: string | Uint8Array): void;
}
export interface HostWebRoute {
    kind: 'exact' | 'prefix';
    path: string;
    handler: (req: HostHttpRequest, res: HostHttpResponse) => void | Promise<void>;
}
export interface HostWebServer {
    register(route: HostWebRoute): () => void;
}
export interface HostConnectionService {
    requestRejection?(request: {
        headers: Record<string, string | string[] | undefined>;
    }): 401 | 403 | undefined;
    admit?(request: {
        headers: Record<string, string | string[] | undefined>;
    }): unknown;
}
export interface HostSessionEvent {
    type: string;
    seq: number;
    time: number;
    data?: Record<string, unknown>;
}
export interface HostSession {
    header: {
        cwd?: string;
    };
    snapshotEvents(): readonly HostSessionEvent[];
}
export interface HostSessionStore {
    get(id: string): HostSession | undefined;
}
export interface HostToolRunContext {
    signal: AbortSignal;
    agent?: {
        session: {
            id: string;
        };
    };
}
export interface HostToolsService {
    register(tool: unknown): () => void;
}
export interface HostLlmService {
    stream(options: Record<string, unknown>): AsyncIterable<unknown>;
    resolveModelInfo?(provider: string, model: string): Promise<unknown>;
}
export interface HostContext extends CordisContext {
    webServer: HostWebServer;
    sessions: HostSessionStore;
    connection: HostConnectionService;
    tools: HostToolsService;
    profileContext?: {
        home?: string;
    };
    workingDirectory?: {
        get(session: HostSession): string | undefined;
    };
    sessionPersistence?: {
        stat?(sessionId: string): Promise<{
            header: {
                cwd?: string;
            };
        } | undefined>;
    };
    agents?: {
        get(id: string): {
            options?: {
                provider?: unknown;
                model?: unknown;
            };
        } | undefined;
    };
    agentDefaultModel?: {
        currentSelection(): unknown;
    };
    llm?: HostLlmService;
}
