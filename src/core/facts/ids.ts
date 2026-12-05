import type { Unit } from './types'

/** 基础字段：直接取自报表。 */
export const BASE_FACT_IDS = [
  'bs.total_assets',
  'bs.total_liabilities',
  'bs.total_equity',
  'bs.total_current_assets',
  'bs.total_current_liabilities',
  'bs.cash',
  'bs.inventory',
  'bs.receivables',
  'bs.goodwill',
  'bs.fixed_assets',
  'bs.cip',
  'bs.short_loan',
  'bs.long_loan',
  'bs.bond_payable',
  'is.revenue',
  'is.cost_of_sales',
  'is.operating_profit',
  'is.total_profit',
  'is.income_tax',
  'is.net_profit',
  'is.parent_net_profit',
  'is.rd_expense',
  'is.finance_expense',
  'cf.operating_cash_flow',
  'cf.capex',
] as const

/** 派生字段：由基础字段计算，可信度取依赖最小值。 */
export const DERIVED_FACT_IDS = [
  'mk.roe',
  'mk.roic',
  'mk.gross_margin',
  'mk.debt_ratio',
  'mk.goodwill_to_equity',
  'mk.rd_to_revenue',
] as const

export type BaseFactId = (typeof BASE_FACT_IDS)[number]
export type DerivedFactId = (typeof DERIVED_FACT_IDS)[number]
export type FactId = BaseFactId | DerivedFactId

export const ALL_FACT_IDS: readonly FactId[] = [...BASE_FACT_IDS, ...DERIVED_FACT_IDS]

export interface FactSpec {
  label: string
  unit: Unit
}

const CNY = 'CNY' as const
const RATIO = 'ratio' as const

export const FACT_SPECS: Record<FactId, FactSpec> = {
  'bs.total_assets': { label: '总资产', unit: CNY },
  'bs.total_liabilities': { label: '总负债', unit: CNY },
  'bs.total_equity': { label: '所有者权益', unit: CNY },
  'bs.total_current_assets': { label: '流动资产', unit: CNY },
  'bs.total_current_liabilities': { label: '流动负债', unit: CNY },
  'bs.cash': { label: '货币资金', unit: CNY },
  'bs.inventory': { label: '存货', unit: CNY },
  'bs.receivables': { label: '应收账款', unit: CNY },
  'bs.goodwill': { label: '商誉', unit: CNY },
  'bs.fixed_assets': { label: '固定资产', unit: CNY },
  'bs.cip': { label: '在建工程', unit: CNY },
  'bs.short_loan': { label: '短期借款', unit: CNY },
  'bs.long_loan': { label: '长期借款', unit: CNY },
  'bs.bond_payable': { label: '应付债券', unit: CNY },
  'is.revenue': { label: '营业收入', unit: CNY },
  'is.cost_of_sales': { label: '营业成本', unit: CNY },
  'is.operating_profit': { label: '营业利润', unit: CNY },
  'is.total_profit': { label: '利润总额', unit: CNY },
  'is.income_tax': { label: '所得税费用', unit: CNY },
  'is.net_profit': { label: '净利润', unit: CNY },
  'is.parent_net_profit': { label: '归母净利润', unit: CNY },
  'is.rd_expense': { label: '研发费用', unit: CNY },
  'is.finance_expense': { label: '财务费用', unit: CNY },
  'cf.operating_cash_flow': { label: '经营活动现金流净额', unit: CNY },
  'cf.capex': { label: '购建长期资产支付的现金', unit: CNY },
  'mk.roe': { label: 'ROE（归母净利润/平均净资产）', unit: RATIO },
  'mk.roic': { label: 'ROIC（营业利润/(总资产-流动负债)）', unit: RATIO },
  'mk.gross_margin': { label: '毛利率', unit: RATIO },
  'mk.debt_ratio': { label: '资产负债率', unit: RATIO },
  'mk.goodwill_to_equity': { label: '商誉/净资产', unit: RATIO },
  'mk.rd_to_revenue': { label: '研发/营收', unit: RATIO },
}

export function isBaseFactId(id: string): id is BaseFactId {
  return (BASE_FACT_IDS as readonly string[]).includes(id)
}

export function isDerivedFactId(id: string): id is DerivedFactId {
  return (DERIVED_FACT_IDS as readonly string[]).includes(id)
}

export function factLabel(id: string): string {
  return (FACT_SPECS as Record<string, FactSpec | undefined>)[id]?.label ?? id
}
