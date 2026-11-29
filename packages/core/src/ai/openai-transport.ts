import type { LlmInvoker, LlmInvokeRequest, LlmInvokeResult } from '../types.ts'

export interface OpenAiTransportConfig {
  providerName?: string
  baseUrl: string
  apiKey: string
  model: string
  temperature?: number
  timeoutMs?: number
}

export interface OpenAiProviderPreset {
  id: string
  label: string
  baseUrl: string
  defaultModel: string
  requiresApiKey: boolean
}

export const OPENAI_PROVIDER_PRESETS: readonly OpenAiProviderPreset[] = [
  {
    id: 'deepseek',
    label: 'DeepSeek 官方',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    requiresApiKey: true,
  },
  {
    id: 'siliconflow',
    label: '硅基流动 (SiliconFlow)',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    requiresApiKey: true,
  },
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    requiresApiKey: true,
  },
  {
    id: 'ollama',
    label: '本地 Ollama / 私有化内网',
    baseUrl: 'http://127.0.0.1:11434/v1',
    defaultModel: 'qwen2.5:14b',
    requiresApiKey: false,
  },
]

export function normalizeChatCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '')
  if (!trimmed) {
    throw new Error('请先在「模型设置」中填写 API Base URL')
  }
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed
  return `${trimmed}/chat/completions`
}

export function createOpenAiLlmInvoker(
  config: OpenAiTransportConfig,
  fetchImpl: typeof fetch = globalThis.fetch,
): LlmInvoker {
  return async (req: LlmInvokeRequest): Promise<LlmInvokeResult> => {
    const endpoint = normalizeChatCompletionsUrl(config.baseUrl)
    const model = config.model.trim()
    if (!model) {
      throw new Error('请先在「模型设置」中填写模型名称（Model）')
    }

    const headers: Record<string, string> = {
      'content-type': 'application/json',
    }
    const key = config.apiKey.trim()
    if (key) {
      headers.authorization = `Bearer ${key}`
    }

    const timeoutMs = config.timeoutMs ?? 90_000
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new Error('模型请求超时')), timeoutMs)
    const onExternalAbort = (): void => controller.abort(req.signal?.reason)
    if (req.signal) {
      if (req.signal.aborted) {
        clearTimeout(timer)
        throw new Error('请求已取消')
      }
      req.signal.addEventListener('abort', onExternalAbort, { once: true })
    }

    try {
      const resp = await fetchImpl(endpoint, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: config.temperature ?? 0.2,
          max_tokens: req.maxTokens ?? 2048,
          messages: [
            { role: 'system', content: req.system },
            { role: 'user', content: req.user },
          ],
        }),
      })

      if (!resp.ok) {
        const errBody = await resp.text().catch(() => '')
        const detail = errBody.trim().slice(0, 240)
        throw new Error(`模型接口返回 HTTP ${resp.status}${detail ? `：${detail}` : ''}`)
      }

      const data = await resp.json() as {
        model?: string
        choices?: Array<{
          message?: { content?: string | Array<{ type?: string; text?: string }> }
          finish_reason?: string
        }>
        error?: { message?: string }
      }

      if (data.error?.message) {
        throw new Error(`模型接口报错：${data.error.message}`)
      }

      const content = data.choices?.[0]?.message?.content
      const text = typeof content === 'string'
        ? content.trim()
        : Array.isArray(content)
          ? content.map(part => (typeof part?.text === 'string' ? part.text : '')).join('').trim()
          : ''

      if (!text) {
        const finish = data.choices?.[0]?.finish_reason ?? 'unknown'
        throw new Error(`模型返回内容为空（finish=${finish}），请重试或检查模型配置`)
      }

      return {
        text,
        provider: config.providerName?.trim() || new URL(endpoint).host,
        model: data.model || model,
      }
    } finally {
      clearTimeout(timer)
      if (req.signal) {
        req.signal.removeEventListener('abort', onExternalAbort)
      }
    }
  }
}

export async function testOpenAiConnection(
  config: OpenAiTransportConfig,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<{ ok: boolean; latencyMs: number; model: string; reply: string }> {
  const started = Date.now()
  const invoke = createOpenAiLlmInvoker({ ...config, timeoutMs: 25_000 }, fetchImpl)
  const res = await invoke({
    system: '你是连通性测试助手，只回复“OK”。',
    user: '请回复 OK',
    maxTokens: 16,
  })
  return {
    ok: true,
    latencyMs: Date.now() - started,
    model: res.model ?? config.model,
    reply: res.text.slice(0, 40),
  }
}
