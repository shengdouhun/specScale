import { describe, expect, it } from 'vitest'

import { evaluateTeacher } from '@/core/scorecard/evaluate'
import { TEACHER_BY_ID } from '@/core/scorecard/teachers'
import type { TeacherConfig } from '@/core/scorecard/types'
import type { MarketSnapshot } from '@/core/market/types'
import type { FactBase } from '@/core/facts/types'
import { buildFactBase } from '../facts/helpers'
import type { ValueOverrides } from '../facts/helpers'

const PERIODS = ['2021A', '2022A', '2023A', '2024A', '2025A']

const MARKET: MarketSnapshot = {
  hkCode: '09999',
  aCode: '600000',
  price: 10,
  marketCap: 1e10,
  pe: 8,
  pb: 0.5,
  currency: 'HKD',
  asOf: '2026-12-05',
  source: 'test',
}

function strongOverrides(): ValueOverrides {
  return {
    'is.revenue': [100, 110, 121, 133.1, 146.41],
    'is.cost_of_sales': [40, 44, 48.4, 53.24, 58.56],
    'is.parent_net_profit': [10, 11, 12.1, 13.31, 14.64],
    'is.operating_profit': [14, 15.4, 16.9, 18.6, 20.5],
    'is.rd_expense': [5, 5.5, 6, 6.6, 7.3],
    'is.net_profit': [12, 13.2, 14.5, 16, 17.5],
    'is.income_tax': [2, 2.2, 2.4, 2.6, 2.9],
    'bs.total_assets': [100, 105, 110, 115, 120],
    'bs.total_liabilities': [30, 31, 32, 33, 34],
    'bs.total_equity': [70, 74, 78, 82, 86],
    'bs.total_current_assets': [40, 42, 44, 46, 48],
    'bs.total_current_liabilities': [20, 21, 22, 23, 24],
    'bs.cash': [10, 11, 12, 13, 14],
    'bs.inventory': [5, 5, 5, 5, 5],
    'bs.receivables': [8, 8, 8, 8, 8],
    'bs.goodwill': [1, 1, 1, 1, 1],
    'bs.fixed_assets': [30, 31, 32, 33, 34],
    'bs.cip': [2, 2, 2, 2, 2],
    'bs.short_loan': [5, 5, 5, 5, 5],
    'bs.long_loan': [10, 10, 10, 10, 10],
    'bs.bond_payable': [0, 0, 0, 0, 0],
    'is.finance_expense': [1, 1, 1, 1, 1],
    'cf.operating_cash_flow': [10, 11, 12, 13, 14],
    'cf.capex': [5, 5, 5, 5, 5],
  }
}

function makeFacts(overrides: ValueOverrides, industry = '制造'): FactBase {
  const base = buildFactBase(PERIODS, overrides)
  return { ...base, company: { ...base.company, industry } }
}

function teacher(id: string): TeacherConfig {
  const config = TEACHER_BY_ID.get(id)
  if (!config) {
    throw new Error(`缺少老师配置 ${id}`)
  }
  return config
}

describe('评分引擎', () => {
  it('优秀且便宜的公司得到 pass', () => {
    const facts = makeFacts(strongOverrides())
    const result = evaluateTeacher(teacher('graham'), facts, MARKET)
    expect(result.verdict).toBe('pass')
    expect(result.composite).toBeGreaterThanOrEqual(70)
    expect(result.dimensions).toHaveLength(5)
  })

  it('一票否决触发时结论为 reject 并带上规则与依据', () => {
    const overrides = strongOverrides()
    overrides['bs.goodwill'] = [40, 40, 40, 40, 40]
    const facts = makeFacts(overrides)
    const result = evaluateTeacher(teacher('graham'), facts, MARKET)

    expect(result.verdict).toBe('reject')
    const veto = result.vetoes.find((item) => item.ruleId === 'graham-goodwill-heavy')
    expect(veto?.triggered).toBe(true)
    expect(veto?.factRef).toBe('bs.goodwill')
  })

  it('没有价格时结论为 insufficient-data，而不是硬打分', () => {
    const facts = makeFacts(strongOverrides())
    const noPrice: MarketSnapshot = { ...MARKET, pb: null, pe: null, price: null }
    const result = evaluateTeacher(teacher('graham'), facts, noPrice)

    expect(result.verdict).toBe('insufficient-data')
    expect(result.composite).toBeNull()
  })

  it('银行的毛利率规则被跳过，不用 0 分凑数', () => {
    const facts = makeFacts(strongOverrides(), '银行')
    const result = evaluateTeacher(teacher('buffett'), facts, MARKET)
    const moat = result.dimensions.find((dimension) => dimension.dimensionId === 'moat')

    expect(moat?.factRefs).toContain('mk.roe')
    expect(moat?.factRefs).not.toContain('mk.gross_margin')
  })

  it('银行不触发只适用于一般企业的否决规则', () => {
    const overrides = strongOverrides()
    overrides['is.rd_expense'] = [0, 0, 0, 0, 0]
    const facts = makeFacts(overrides, '银行')
    const result = evaluateTeacher(teacher('fisher'), facts, MARKET)

    expect(result.vetoes.find((item) => item.ruleId === 'fisher-no-rd')).toBeUndefined()
  })

  it('同一输入两次评分结果完全一致', () => {
    const facts = makeFacts(strongOverrides())
    const first = evaluateTeacher(teacher('buffett'), facts, MARKET)
    const second = evaluateTeacher(teacher('buffett'), facts, MARKET)
    expect(JSON.stringify(first)).toBe(JSON.stringify(second))
  })

  it('维度可信度等于所用字段的最小值', () => {
    const facts = makeFacts(strongOverrides())
    const result = evaluateTeacher(teacher('graham'), facts, MARKET)
    const price = result.dimensions.find((dimension) => dimension.dimensionId === 'price')
    // 价格维度用行情数据，可信度固定 0.9
    expect(price?.confidence).toBe(0.9)
  })
})
