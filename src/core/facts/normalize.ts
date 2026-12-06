import { CONFIDENCE_AUDITED_ANNUAL } from './confidence'
import { deriveFacts } from './derive'
import { BASE_FACT_IDS, FACT_SPECS } from './ids'
import type { BaseFactId } from './ids'
import type { CompanyRef, FactBase, FactSeries } from './types'
export interface RawReport {
  reportName: string
  rows: Record<string, unknown>[]
}

export interface CompanyReports {
  balance: RawReport
  income: RawReport
  cashflow: RawReport
}

type Statement = 'balance' | 'income' | 'cashflow'

interface FieldMapping {
  statement: Statement
  field: string
}

/** 字段 id -> 上游报表与字段名。上游改名字时只改这一张表。 */
const FIELD_MAP: Record<BaseFactId, FieldMapping> = {
  'bs.total_assets': { statement: 'balance', field: 'TOTAL_ASSETS' },
  'bs.total_liabilities': { statement: 'balance', field: 'TOTAL_LIABILITIES' },
  'bs.total_equity': { statement: 'balance', field: 'TOTAL_EQUITY' },
  'bs.total_current_assets': { statement: 'balance', field: 'TOTAL_CURRENT_ASSETS' },
  'bs.total_current_liabilities': { statement: 'balance', field: 'TOTAL_CURRENT_LIAB' },
  'bs.cash': { statement: 'balance', field: 'MONETARYFUNDS' },
  'bs.inventory': { statement: 'balance', field: 'INVENTORY' },
  'bs.receivables': { statement: 'balance', field: 'ACCOUNTS_RECE' },
  'bs.goodwill': { statement: 'balance', field: 'GOODWILL' },
  'bs.fixed_assets': { statement: 'balance', field: 'FIXED_ASSET' },
  'bs.cip': { statement: 'balance', field: 'CIP' },
  'bs.short_loan': { statement: 'balance', field: 'SHORT_LOAN' },
  'bs.long_loan': { statement: 'balance', field: 'LONG_LOAN' },
  'bs.bond_payable': { statement: 'balance', field: 'BOND_PAYABLE' },
  'is.revenue': { statement: 'income', field: 'TOTAL_OPERATE_INCOME' },
  'is.cost_of_sales': { statement: 'income', field: 'OPERATE_COST' },
  'is.operating_profit': { statement: 'income', field: 'OPERATE_PROFIT' },
  'is.total_profit': { statement: 'income', field: 'TOTAL_PROFIT' },
  'is.income_tax': { statement: 'income', field: 'INCOME_TAX' },
  'is.net_profit': { statement: 'income', field: 'NETPROFIT' },
  'is.parent_net_profit': { statement: 'income', field: 'PARENT_NETPROFIT' },
  'is.rd_expense': { statement: 'income', field: 'RESEARCH_EXPENSE' },
  'is.finance_expense': { statement: 'income', field: 'FINANCE_EXPENSE' },
  'cf.operating_cash_flow': { statement: 'cashflow', field: 'NETCASH_OPERATE' },
  'cf.capex': { statement: 'cashflow', field: 'CONSTRUCT_LONG_ASSET' },
}

function annualYear(row: Record<string, unknown>): string | null {
  const raw = row.REPORT_DATE
  if (typeof raw !== 'string') {
    return null
  }
  const date = raw.slice(0, 10)
  return date.endsWith('-12-31') ? date.slice(0, 4) : null
}

function indexByYear(report: RawReport): Map<string, Record<string, unknown>> {
  const map = new Map<string, Record<string, unknown>>()
  for (const row of report.rows) {
    const year = annualYear(row)
    if (year !== null && !map.has(year)) {
      map.set(year, row)
    }
  }
  return map
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

/**
 * 把三个报表的原始行对齐成 Fact Base。
 * 只保留三张表都有的年报期间，最多取最近 `yearCount` 年。
 */
export function buildFactBase(
  company: CompanyRef,
  reports: CompanyReports,
  fetchedAt: string,
  yearCount = 5,
): FactBase {
  const indexes: Record<Statement, Map<string, Record<string, unknown>>> = {
    balance: indexByYear(reports.balance),
    income: indexByYear(reports.income),
    cashflow: indexByYear(reports.cashflow),
  }

  const years = [...indexes.balance.keys()]
    .filter((year) => indexes.income.has(year) && indexes.cashflow.has(year))
    .sort()
    .slice(-yearCount)

  if (years.length === 0) {
    throw new Error('三张报表没有可对齐的年报期间')
  }

  const periods = years.map((year) => `${year}A`)
  const facts: Record<string, FactSeries> = {}

  for (const id of BASE_FACT_IDS) {
    const mapping = FIELD_MAP[id]
    const report = reports[mapping.statement]
    const index = indexes[mapping.statement]

    const points = years.map((year, position) => {
      const row = index.get(year)
      const value = row ? toNumber(row[mapping.field]) : null
      return {
        period: periods[position] ?? '',
        value,
        source: `eastmoney:${report.reportName}`,
        confidence: value === null ? 0 : CONFIDENCE_AUDITED_ANNUAL,
      }
    })

    facts[id] = {
      unit: FACT_SPECS[id].unit,
      derived: false,
      dependsOn: [],
      points,
    }
  }

  Object.assign(facts, deriveFacts(facts, periods))

  const missing = Object.keys(facts)
    .filter((id) => facts[id]?.points.every((point) => point.value === null))
    .sort()

  return {
    schemaVersion: 1,
    company,
    accountingStandard: 'CAS',
    currency: 'CNY',
    periods,
    facts,
    missing,
    meta: { adapter: 'eastmoney', fetchedAt },
  }
}
