import type { FactId } from '../facts/ids'
import type { MarketMetricId } from '../market/types'
import type { Verdict } from '../../types/report'

export type Aggregate = 'latest' | 'average' | 'cagr' | 'stdev'

export type Sector = 'general' | 'financial'

/** 规则适用范围：all 表示不限行业 */
export type IndustryScope = 'all' | Sector

export type DimensionId = 'asset-discount' | 'moat' | 'growth' | 'management' | 'price'

export const DIMENSION_IDS: readonly DimensionId[] = [
  'asset-discount',
  'moat',
  'growth',
  'management',
  'price',
]

/** 评分可以消费的指标：财报事实或行情指标 */
export type MetricId = FactId | MarketMetricId

export interface Band {
  /** 阈值；upTo 表示「小于等于」，atLeast 表示「大于等于」 */
  bound: number
  score: number
}

export interface Rule {
  id: string
  dimensionId: DimensionId
  metricId: MetricId
  aggregate: Aggregate
  direction: 'upTo' | 'atLeast'
  /** 配置里按方向排好序，引擎会再排一次以防手误 */
  bands: Band[]
  weight: number
  industries: IndustryScope
  /** 阈值理由，便于校准与评审 */
  note: string
}

export interface VetoRule {
  id: string
  metricId: MetricId
  aggregate: Aggregate
  operator: 'gt' | 'lt'
  threshold: number
  industries: IndustryScope
  factRefs: string[]
  note: string
}

export interface TeacherConfig {
  masterId: string
  name: string
  weights: Record<DimensionId, number>
  passThreshold: number
  watchThreshold: number
  /** 没有价格就不给「通过」 */
  requiresPrice: boolean
  rules: Rule[]
  vetoes: VetoRule[]
}

export interface RuleOutcome {
  ruleId: string
  metricId: MetricId
  value: number
  score: number
  confidence: number
}

export interface DimensionOutcome {
  dimensionId: DimensionId
  score: number
  confidence: number
  factRefs: string[]
  rules: RuleOutcome[]
}

export interface VetoOutcome {
  ruleId: string
  triggered: boolean
  factRef?: string
}

export interface ScorecardOutcome {
  masterId: string
  verdict: Verdict
  /** 0-100，保留一位小数；数据不足时为 null */
  composite: number | null
  confidence: number
  dimensions: DimensionOutcome[]
  vetoes: VetoOutcome[]
  missingInputs: string[]
  oneLiner: string
}
