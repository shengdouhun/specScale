import { describe, expect, it } from 'vitest'

import { readLlmConfig } from '@/core/roundtable/config'

describe('模型配置', () => {
  it('三个变量齐全时返回配置', () => {
    const config = readLlmConfig({
      LLM_BASE_URL: 'https://api.example.com/v1/',
      LLM_MODEL: 'demo-model',
      LLM_API_KEY: 'test-key',
    })
    expect(config).not.toBeNull()
    expect(config?.baseUrl).toBe('https://api.example.com/v1')
    expect(config?.model).toBe('demo-model')
  })

  it('缺任意一个即视为未配置', () => {
    expect(readLlmConfig({ LLM_MODEL: 'x', LLM_API_KEY: 'k' })).toBeNull()
    expect(readLlmConfig({ LLM_BASE_URL: 'u', LLM_API_KEY: 'k' })).toBeNull()
    expect(readLlmConfig({ LLM_BASE_URL: 'u', LLM_MODEL: 'm' })).toBeNull()
    expect(readLlmConfig({})).toBeNull()
  })
})
