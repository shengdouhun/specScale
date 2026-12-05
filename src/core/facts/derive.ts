import { derivedConfidence } from './confidence'
import type { DerivedFactId } from './ids'
import type { FactSeries, Unit } from './types'

type SeriesMap = Record<string, FactSeries>

interface DerivedDefinition {
  id: DerivedFactId
  dependsOn: string[]
  unit: Unit
  /** 返回 null 表示无法计算 */
  compute: (values: Record<string, readonly (number | null)[]>, index: number) => number | null
}

function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6
}

function safeDivide(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return null
  }
  return round6(numerator / denominator)
}

function valueAt(
  values: Record<string, readonly (number | null)[]>,
  id: string,
  index: number,
): number | null {
  const series = values[id]
  return series?.[index] ?? null
}

const DEFINITIONS: readonly DerivedDefinition[] = [
  {
    id: 'mk.gross_margin',
    dependsOn: ['is.revenue', 'is.cost_of_sales'],
    unit: 'ratio',
    compute: (values, index) => {
      const revenue = valueAt(values, 'is.revenue', index)
      const cost = valueAt(values, 'is.cost_of_sales', index)
      return revenue === null || cost === null ? null : safeDivide(revenue - cost, revenue)
    },
  },
  {
    id: 'mk.debt_ratio',
    dependsOn: ['bs.total_liabilities', 'bs.total_assets'],
    unit: 'ratio',
    compute: (values, index) => {
      const liabilities = valueAt(values, 'bs.total_liabilities', index)
      const assets = valueAt(values, 'bs.total_assets', index)
      return liabilities === null || assets === null ? null : safeDivide(liabilities, assets)
    },
  },
  {
    id: 'mk.goodwill_to_equity',
    dependsOn: ['bs.goodwill', 'bs.total_equity'],
    unit: 'ratio',
    compute: (values, index) => {
      const goodwill = valueAt(values, 'bs.goodwill', index)
      const equity = valueAt(values, 'bs.total_equity', index)
      return goodwill === null || equity === null ? null : safeDivide(goodwill, equity)
    },
  },
  {
    id: 'mk.rd_to_revenue',
    dependsOn: ['is.rd_expense', 'is.revenue'],
    unit: 'ratio',
    compute: (values, index) => {
      const rd = valueAt(values, 'is.rd_expense', index)
      const revenue = valueAt(values, 'is.revenue', index)
      return rd === null || revenue === null ? null : safeDivide(rd, revenue)
    },
  },
  {
    id: 'mk.roic',
    dependsOn: ['is.operating_profit', 'bs.total_assets', 'bs.total_current_liabilities'],
    unit: 'ratio',
    compute: (values, index) => {
      const operatingProfit = valueAt(values, 'is.operating_profit', index)
      const assets = valueAt(values, 'bs.total_assets', index)
      const currentLiabilities = valueAt(values, 'bs.total_current_liabilities', index)
      if (operatingProfit === null || assets === null || currentLiabilities === null) {
        return null
      }
      return safeDivide(operatingProfit, assets - currentLiabilities)
    },
  },
  {
    id: 'mk.roe',
    dependsOn: ['is.parent_net_profit', 'bs.total_equity'],
    unit: 'ratio',
    compute: (values, index) => {
      const netProfit = valueAt(values, 'is.parent_net_profit', index)
      const equity = valueAt(values, 'bs.total_equity', index)
      if (netProfit === null || equity === null) {
        return null
      }
      if (index === 0) {
        // 第一期没有上一年可比，用当期净资产代替平均值
        return safeDivide(netProfit, equity)
      }
      const previous = valueAt(values, 'bs.total_equity', index - 1)
      if (previous === null) {
        // 上一年缺失时无法得到平均净资产，宁可返回 null 也不偷换口径
        return null
      }
      return safeDivide(netProfit, (previous + equity) / 2)
    },
  },
]

function collectValues(
  base: SeriesMap,
  periods: readonly string[],
): Record<string, readonly (number | null)[]> {
  const values: Record<string, (number | null)[]> = {}
  for (const [id, series] of Object.entries(base)) {
    values[id] = periods.map((_, index) => series.points[index]?.value ?? null)
  }
  return values
}

function collectConfidences(
  base: SeriesMap,
  periods: readonly string[],
): Record<string, readonly number[]> {
  const confidences: Record<string, number[]> = {}
  for (const [id, series] of Object.entries(base)) {
    confidences[id] = periods.map((_, index) => series.points[index]?.confidence ?? 0)
  }
  return confidences
}

/**
 * 由基础字段计算派生指标。派生值继承依赖字段的最低可信度。
 */
export function deriveFacts(
  base: SeriesMap,
  periods: readonly string[],
): Record<string, FactSeries> {
  const values = collectValues(base, periods)
  const confidences = collectConfidences(base, periods)
  const derived: Record<string, FactSeries> = {}

  for (const definition of DEFINITIONS) {
    const points = periods.map((period, index) => {
      const value = definition.compute(values, index)
      if (value === null) {
        return { period, value: null, source: 'derived', confidence: 0 }
      }
      const deps = definition.dependsOn.map(
        (id) => (confidences[id] ?? [])[index] ?? 0,
      )
      return {
        period,
        value,
        source: 'derived',
        confidence: derivedConfidence(deps),
      }
    })

    derived[definition.id] = {
      unit: definition.unit,
      derived: true,
      dependsOn: [...definition.dependsOn],
      points,
    }
  }

  return derived
}
