import type { LlmConfig } from '@/core/roundtable/config'

const STORAGE_KEY = 'specscale.llm.credentials'

export interface StoredCredentials {
  baseUrl: string
  model: string
  apiKey: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function loadCredentials(): StoredCredentials | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    const baseUrl = typeof parsed.baseUrl === 'string' ? parsed.baseUrl.trim() : ''
    const model = typeof parsed.model === 'string' ? parsed.model.trim() : ''
    const apiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : ''
    if (!baseUrl || !model || !apiKey) return null
    return { baseUrl, model, apiKey }
  } catch {
    return null
  }
}

export function saveCredentials(credentials: StoredCredentials): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials))
}

export function clearCredentials(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STORAGE_KEY)
}

export function toLlmConfig(credentials: StoredCredentials): LlmConfig {
  return {
    baseUrl: credentials.baseUrl.replace(/\/+$/, ''),
    model: credentials.model,
    apiKey: credentials.apiKey,
  }
}

/** 设置页回显用：只露出首尾几位，避免整串 key 出现在屏幕上。 */
export function maskKey(key: string): string {
  if (key.length <= 8) return '••••'
  return `${key.slice(0, 4)}••••${key.slice(-4)}`
}
