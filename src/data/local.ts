import type { FactBase } from '@/core/facts/types'
import type { MarketSnapshot } from '@/core/market/types'
import type { DebateEntry } from '@/types/report'
import { CATALOG } from './reports'

const factLoaders = import.meta.glob('../../data/facts/*.json') as Record<
  string,
  () => Promise<{ default: FactBase }>
>
const marketLoaders = import.meta.glob('../../data/market/*.json') as Record<
  string,
  () => Promise<{ default: MarketSnapshot }>
>

function findKey(loaders: Record<string, unknown>, suffix: string): string | undefined {
  return Object.keys(loaders).find((path) => path.endsWith(suffix))
}

export interface Evidence {
  facts: FactBase
  market: MarketSnapshot
}

/** 按需加载某只标的的事实与行情，只在生成辩论时调用。 */
export async function loadEvidence(ticker: string): Promise<Evidence | null> {
  const entry = CATALOG.find((item) => item.hkCode === ticker)
  if (!entry) return null

  const factKey = findKey(factLoaders, `/${entry.aCode}.json`)
  const marketKey = findKey(marketLoaders, `/${entry.hkCode}.json`)
  if (!factKey || !marketKey) return null

  const [factModule, marketModule] = await Promise.all([
    factLoaders[factKey]!(),
    marketLoaders[marketKey]!(),
  ])
  return { facts: factModule.default, market: marketModule.default }
}

const DEBATE_PREFIX = 'specscale.debates.'

export function loadLocalDebate(ticker: string): DebateEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(`${DEBATE_PREFIX}${ticker}`)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as DebateEntry[]) : []
  } catch {
    return []
  }
}

export function saveLocalDebate(ticker: string, entries: DebateEntry[]): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(`${DEBATE_PREFIX}${ticker}`, JSON.stringify(entries))
}

export function clearLocalDebate(ticker: string): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(`${DEBATE_PREFIX}${ticker}`)
}
