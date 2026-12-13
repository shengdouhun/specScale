import { invoke } from '@tauri-apps/api/core'

import type { MarketSnapshot } from '@/core/market/types'
import type { CompanyReports } from '@/core/facts/normalize'

export interface RemoteCandidate {
  name: string
  code: string
  market: 'A' | 'HK'
  kind: string
}

/** 只有桌面端（Tauri）才有本地取数通道；PWA 没有。 */
export function isDesktop(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

function ensureDesktop(): void {
  if (!isDesktop()) {
    throw new Error('在线获取仅在桌面端可用')
  }
}

export async function searchStock(query: string): Promise<RemoteCandidate[]> {
  if (!isDesktop()) return []
  return invoke<RemoteCandidate[]>('search_stock', { query })
}

export interface RemoteCompany {
  name: string | null
  industry: string | null
}

export async function fetchCompany(aCode: string): Promise<RemoteCompany> {
  ensureDesktop()
  return invoke<RemoteCompany>('fetch_company', { aCode })
}

export async function fetchHkStatements(hkCode: string): Promise<CompanyReports> {
  ensureDesktop()
  return invoke<CompanyReports>('fetch_hk_statements', { hkCode })
}

export async function fetchStatements(aCode: string): Promise<CompanyReports> {
  ensureDesktop()
  return invoke<CompanyReports>('fetch_statements', { aCode })
}

interface RawQuote {
  hkCode: string
  price: number | null
  pe: number | null
  pb: number | null
  marketCap: number | null
  currency: 'HKD'
  source: string
}

interface RawAMarket {
  aCode: string
  price: number | null
  pe: number | null
  pb: number | null
  marketCap: number | null
  currency: 'CNY'
  source: string
}

export async function fetchAMarket(aCode: string): Promise<MarketSnapshot> {
  ensureDesktop()
  const quote = await invoke<RawAMarket>('fetch_a_market', { aCode })
  return {
    ...quote,
    asOf: new Date().toISOString().slice(0, 10),
  }
}

export async function fetchMarket(hkCode: string): Promise<MarketSnapshot> {
  ensureDesktop()
  const quote = await invoke<RawQuote>('fetch_market', { hkCode })
  return {
    ...quote,
    aCode: '',
    asOf: new Date().toISOString().slice(0, 10),
  }
}
