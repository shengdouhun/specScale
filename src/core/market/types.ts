/**
 * 行情快照契约。
 *
 * 与 Fact Base 刻意分开：行情是港币、天天变；财报是人民币、一年一次。
 * 评分只取 PB / PE 这类无量纲比率，避免两种币种直接相减。
 */

export interface MarketSnapshot {
  /** 港股代码，5 位；纯 A 股标的没有这个字段 */
  hkCode?: string
  /** 对应 A 股代码，6 位 */
  aCode: string
  /** H 股最新价（港元） */
  price: number | null
  /** 总市值（港元） */
  marketCap: number | null
  /** 市盈率（TTM） */
  pe: number | null
  /** 市净率 */
  pb: number | null
  currency: 'HKD' | 'CNY'
  /** 行情日期，YYYY-MM-DD */
  asOf: string
  /** 来源标识 */
  source: string
}

/** 评分可用的行情指标 id。 */
export const MARKET_METRIC_IDS = ['market.price', 'market.pe', 'market.pb'] as const

export type MarketMetricId = (typeof MARKET_METRIC_IDS)[number]

export function isMarketMetricId(id: string): id is MarketMetricId {
  return (MARKET_METRIC_IDS as readonly string[]).includes(id)
}
