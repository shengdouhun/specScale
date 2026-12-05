import { describe, expect, it } from 'vitest'

import { derivedConfidence } from '@/core/facts/confidence'
import type { FactId } from '@/core/facts/ids'
import type { FactBase } from '@/core/facts/types'
import { buildFactBase } from './helpers'

const PERIODS = ['2023A', '2024A']

function values(base: FactBase, id: FactId): (number | null)[] {
  return base.facts[id]?.points.map((point) => point.value) ?? []
}

function confidences(base: FactBase, id: FactId): number[] {
  return base.facts[id]?.points.map((point) => point.confidence) ?? []
}

describe('派生指标', () => {
  it('毛利率 = (营收 - 成本) / 营收', () => {
    const base = buildFactBase(PERIODS, {
      'is.revenue': [1000, 2000],
      'is.cost_of_sales': [600, 1500],
    })
    expect(values(base, 'mk.gross_margin')).toEqual([0.4, 0.25])
  })

  it('资产负债率 = 总负债 / 总资产', () => {
    const base = buildFactBase(PERIODS, {
      'bs.total_liabilities': [400, 500],
      'bs.total_assets': [1000, 2000],
    })
    expect(values(base, 'mk.debt_ratio')).toEqual([0.4, 0.25])
  })

  it('ROIC = 营业利润 / (总资产 - 流动负债)', () => {
    const base = buildFactBase(PERIODS, {
      'is.operating_profit': [100, 200],
      'bs.total_assets': [1000, 1000],
      'bs.total_current_liabilities': [400, 500],
    })
    expect(values(base, 'mk.roic')).toEqual([0.166667, 0.4])
  })

  it('ROE 使用平均净资产，第一期用当期净资产', () => {
    const base = buildFactBase(PERIODS, {
      'is.parent_net_profit': [50, 84],
      'bs.total_equity': [500, 700],
    })
    expect(values(base, 'mk.roe')).toEqual([0.1, 0.14])
  })

  it('上一年净资产缺失时 ROE 返回 null，而不是偷换口径', () => {
    const base = buildFactBase(PERIODS, {
      'is.parent_net_profit': [50, 84],
      'bs.total_equity': [null, 700],
    })
    expect(values(base, 'mk.roe')).toEqual([null, null])
  })

  it('派生值可信度等于依赖字段最小值', () => {
    const base = buildFactBase(
      PERIODS,
      {
        'is.parent_net_profit': [50, 84],
        'bs.total_equity': [500, 700],
      },
      { 'is.parent_net_profit': 0.95, 'bs.total_equity': 0.8 },
    )
    expect(confidences(base, 'mk.roe')).toEqual([0.8, 0.8])
  })

  it('依赖缺失时派生值可信度为 0', () => {
    const base = buildFactBase(PERIODS, {
      'bs.goodwill': [null, null],
      'bs.total_equity': [500, 700],
    })
    expect(values(base, 'mk.goodwill_to_equity')).toEqual([null, null])
    expect(confidences(base, 'mk.goodwill_to_equity')).toEqual([0, 0])
  })

  it('分母为 0 时返回 null', () => {
    const base = buildFactBase(PERIODS, {
      'bs.total_assets': [0, 0],
      'bs.total_liabilities': [10, 20],
    })
    expect(values(base, 'mk.debt_ratio')).toEqual([null, null])
  })
})

describe('可信度规则', () => {
  it('取依赖最小值，任一缺失即整体缺失', () => {
    expect(derivedConfidence([0.95, 0.8, 0.9])).toBe(0.8)
    expect(derivedConfidence([0.95, null])).toBe(0)
    expect(derivedConfidence([])).toBe(0)
  })
})
