export interface LlmConfig {
  baseUrl: string
  model: string
  apiKey: string
}

/**
 * 只从环境变量读取凭据，不读文件、不读 localStorage。
 * 任一项缺失即视为未配置，调用方应安静降级。
 */
export function readLlmConfig(
  source: Record<string, string | undefined>,
): LlmConfig | null {
  const baseUrl = source.LLM_BASE_URL?.trim()
  const model = source.LLM_MODEL?.trim()
  const apiKey = source.LLM_API_KEY?.trim()

  if (!baseUrl || !model || !apiKey) {
    return null
  }

  return {
    baseUrl: baseUrl.replace(/\/+$/, ''),
    model,
    apiKey,
  }
}
