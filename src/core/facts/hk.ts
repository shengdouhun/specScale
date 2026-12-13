import { CONFIDENCE_AUDITED_ANNUAL } from './confidence'
import { deriveFacts } from './derive'
import { BASE_FACT_IDS, FACT_SPECS } from './ids'
import type { BaseFactId } from './ids'
import type { FactBase, FactSeries } from './types'

export interface HkRawReport {
  reportName: string
  rows: Record<string, unknown>[]
}

export interface HkCompanyReports {
  balance: HkRawReport
  income: HkRawReport
  cashflow: HkRawReport
}

export interface HkCompanyRef {
  name: string
  hkCode: string
  industry?: string
  aCode?: string
}

/** 港股资产负债表科目代码 → 字段 id */
const BALANCE_MAP: Record<string, BaseFactId> = {
  '004009999': 'bs.total_assets',
  '004025999': 'bs.total_liabilities',
  '004036999': 'bs.total_equity',
  '004002999': 'bs.total_current_assets',
  '004011999': 'bs.total_current_liabilities',
  '004002010': 'bs.cash',
  '004002001': 'bs.inventory',
  '004002003': 'bs.receivables',
  '004001002': 'bs.fixed_assets',
  '004011010': 'bs.short_loan',
  '004020001': 'bs.long_loan',
}

/** 港股利润表科目代码 → 字段 id */
const INCOME_MAP: Record<string, BaseFactId> = {
  '004001001': 'is.revenue',
  '004005002': 'is.cost_of_sales',
  '004010999': 'is.operating_profit',
  '004011999': 'is.total_profit',
  '004012001': 'is.income_tax',
  '004012999': 'is.net_profit',
  '004025002': 'is.parent_net_profit',
  '004010010': 'is.rd_expense',
  '004011201': 'is.finance_expense',
}

/** 港股现金流量表科目代码 → 字段 id */
const CASHFLOW_MAP: Record<string, BaseFactId> = {
  '003999': 'cf.operating_cash_flow',
}

/** 资本开支由两项相加，且港股以流出为负，取绝对值 */
const CAPEX_CODES = ['005005', '005007'] as const

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function dateOf(row: Record<string, unknown>): string | null {
  const raw = row.REPORT_DATE
  return typeof raw === 'string' && raw.length >= 10 ? raw.slice(0, 10) : null
}

function yearOf(row: Record<string, unknown>, date: string): string {
  const fiscal = row.FISCAL_YEAR
  if (typeof fiscal === 'number') return String(fiscal)
  if (typeof fiscal === 'string' && /^\d{4}$/.test(fiscal)) return fiscal
  return date.slice(0, 4)
}

function currencyOf(rows: Record<string, unknown>[]): 'CNY' | 'HKD' {
  for (const row of rows) {
    const raw = row.CURRENCY
    if (typeof raw !== 'string') continue
    if (raw.includes('港')) return 'HKD'
    if (raw.includes('人民')) return 'CNY'
  }
  return 'CNY'
}

interface Bucket {
  year: string
  values: Map<string, number | null>
}

function pivot(report: HkRawReport): Map<string, Bucket> {
  const buckets = new Map<string, Bucket>()
  for (const row of report.rows) {
    const date = dateOf(row)
    if (!date) continue
    const bucket = buckets.get(date) ?? { year: yearOf(row, date), values: new Map() }
    const code = row.STD_ITEM_CODE
    if (typeof code === 'string') {
      bucket.values.set(code, toNumber(row.AMOUNT))
    }
    buckets.set(date, bucket)
  }
  return buckets
}

function pick(bucket: Bucket | undefined, code: string): number | null {
  if (!bucket) return null
  const value = bucket.values.get(code)
  return value === undefined ? null : value
}

function capexOf(bucket: Bucket | undefined): number | null {
  if (!bucket) return null
  let total: number | null = null
  for (const code of CAPEX_CODES) {
    const value = bucket.values.get(code)
    if (value !== undefined && value !== null) {
      total = (total ?? 0) + value
    }
  }
  return total === null ? null : Math.abs(total)
}

/**
 * 把港股行式报表转成与 A 股同构的 FactBase。
 * 准则标注为 IFRS，币种取报表实际值，期间按财年组织。
 */
export function buildHkFactBase(
  company: HkCompanyRef,
  reports: HkCompanyReports,
  fetchedAt: string,
  yearCount = 5,
): FactBase {
  const balance = pivot(reports.balance)
  const income = pivot(reports.income)
  const cashflow = pivot(reports.cashflow)

  const dates = [...balance.keys()]
    .filter((date) => income.has(date) && cashflow.has(date))
    .sort()
    .slice(-yearCount)

  if (dates.length === 0) {
    throw new Error('三张港股报表没有可对齐的年报期间')
  }

  const periods = dates.map((date) => `${balance.get(date)?.year ?? date.slice(0, 4)}A`)
  const facts: Record<string, FactSeries> = {}

  const pickFor = (id: BaseFactId, date: string): number | null => {
    if (id === 'cf.capex') return capexOf(cashflow.get(date))
    for (const [code, mapped] of Object.entries(BALANCE_MAP)) {
      if (mapped === id) return pick(balance.get(date), code)
    }
    for (const [code, mapped] of Object.entries(INCOME_MAP)) {
      if (mapped === id) return pick(income.get(date), code)
    }
    for (const [code, mapped] of Object.entries(CASHFLOW_MAP)) {
      if (mapped === id) return pick(cashflow.get(date), code)
    }
    return null
  }

  for (const id of BASE_FACT_IDS) {
    const points = dates.map((date, index) => {
      const value = pickFor(id, date)
      return {
        period: periods[index] ?? '',
        value,
        source: `eastmoney:${reports.balance.reportName}`,
        confidence: value === null ? 0 : CONFIDENCE_AUDITED_ANNUAL,
      }
    })
    facts[id] = { unit: FACT_SPECS[id].unit, derived: false, dependsOn: [], points }
  }

  Object.assign(facts, deriveFacts(facts, periods))

  const missing = Object.keys(facts)
    .filter((id) => facts[id]?.points.every((point) => point.value === null))
    .sort()

  return {
    schemaVersion: 1,
    company: {
      name: company.name,
      hkCode: company.hkCode,
      ...(company.aCode ? { aCode: company.aCode } : {}),
      industry: company.industry ?? '未知',
    },
    accountingStandard: 'IFRS',
    currency: currencyOf(reports.balance.rows),
    periods,
    facts,
    missing,
    meta: { adapter: 'eastmoney-hk-f10', fetchedAt },
  }
}
