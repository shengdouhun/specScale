/**
 * Fact Base 契约（design.md - D4）。
 *
 * 事实底座是全部判断的唯一来源：老师评分、分歧检测、圆桌辩论都只读这里。
 * 因此每个点都必须回答四个问题：值是多少、哪一期、从哪来、有多可信。
 */

export type Unit = 'CNY' | 'percent' | 'ratio' | 'times'

export interface FactPoint {
  /** 报告期，形如 2024A（A 表示已审计年报） */
  period: string
  value: number | null
  /** 来源标识，例如 eastmoney:RPT_F10_FINANCE_GBALANCE；派生值为 derived */
  source: string
  /** 0-1；缺失时为 0 */
  confidence: number
}

export interface FactSeries {
  unit: Unit
  /** 是否为派生指标 */
  derived: boolean
  /** 派生指标依赖的字段 id；基础字段为空数组 */
  dependsOn: string[]
  points: FactPoint[]
}

export interface CompanyRef {
  name: string
  /** 港股代码，5 位，如 02318 */
  hkCode: string
  /** A 股代码，6 位；纯港股公司没有这个字段 */
  aCode?: string
  industry: string
}

export interface FactBaseMeta {
  adapter: string
  /** 抓取时间，ISO 字符串；不参与重放一致性比较 */
  fetchedAt: string
}

export interface FactBase {
  schemaVersion: 1
  company: CompanyRef
  /** 数据来源的会计准则：A 股为 CAS，港股为 IFRS */
  accountingStandard: 'CAS' | 'IFRS'
  /** 报表币种 */
  currency: 'CNY' | 'HKD'
  /** 升序，例如 ['2021A', '2022A', '2023A', '2024A', '2025A'] */
  periods: string[]
  facts: Record<string, FactSeries>
  /** 所有期间都为 null 的字段 id，升序 */
  missing: string[]
  meta: FactBaseMeta
}
