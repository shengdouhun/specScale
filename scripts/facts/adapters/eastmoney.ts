/**
 * 东方财富 F10 报表 adapter。
 *
 * 只负责把上游字段原样搬回来并标明报表名，不做任何解释或换算。
 * 上游改字段时，只改 normalize.ts 的映射表。
 */

export interface RawReport {
  reportName: string
  rows: Record<string, unknown>[]
}

const API_BASE = 'https://datacenter.eastmoney.com/securities/api/data/v1/get'
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

/** 不同行业的报表科目不同：先试一般企业，再试保险、银行、证券。 */
const BALANCE_REPORTS = [
  'RPT_F10_FINANCE_GBALANCE',
  'RPT_F10_FINANCE_IBALANCE',
  'RPT_F10_FINANCE_BBALANCE',
  'RPT_F10_FINANCE_SBALANCE',
] as const

const INCOME_REPORTS = [
  'RPT_F10_FINANCE_GINCOME',
  'RPT_F10_FINANCE_IINCOME',
  'RPT_F10_FINANCE_BINCOME',
  'RPT_F10_FINANCE_SINCOME',
] as const

const CASHFLOW_REPORTS = [
  'RPT_F10_FINANCE_GCASHFLOW',
  'RPT_F10_FINANCE_ICASHFLOW',
  'RPT_F10_FINANCE_BCASHFLOW',
  'RPT_F10_FINANCE_SCASHFLOW',
] as const

export function toSecucode(aCode: string): string {
  const suffix = aCode.startsWith('6') ? 'SH' : 'SZ'
  return `${aCode}.${suffix}`
}

interface ApiPayload {
  result?: { data?: Record<string, unknown>[] } | null
  message?: string
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

async function requestOnce(
  reportName: string,
  secucode: string,
  pageSize: number,
): Promise<Record<string, unknown>[]> {
  const url = new URL(API_BASE)
  url.searchParams.set('reportName', reportName)
  url.searchParams.set('columns', 'ALL')
  url.searchParams.set('pageNumber', '1')
  url.searchParams.set('pageSize', String(pageSize))
  url.searchParams.set('filter', `(SECUCODE="${secucode}")(REPORT_TYPE="年报")`)
  url.searchParams.set('sortColumns', 'REPORT_DATE')
  url.searchParams.set('sortTypes', '-1')

  const response = await fetch(url, {
    headers: { 'user-agent': USER_AGENT },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) {
    throw new Error(`${reportName} HTTP ${response.status}`)
  }

  const payload = (await response.json()) as ApiPayload
  if (!payload.result?.data) {
    if (payload.message === '返回数据为空') {
      return []
    }
    throw new Error(`${reportName} 返回异常：${payload.message ?? 'unknown'}`)
  }
  return payload.result.data
}

async function request(
  reportName: string,
  secucode: string,
  pageSize: number,
): Promise<Record<string, unknown>[]> {
  let lastError: unknown
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await requestOnce(reportName, secucode, pageSize)
    } catch (error) {
      lastError = error
      await sleep(400 * (attempt + 1))
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

async function fetchStatement(
  reportNames: readonly string[],
  secucode: string,
  pageSize: number,
): Promise<RawReport> {
  const errors: string[] = []
  for (const reportName of reportNames) {
    const rows = await request(reportName, secucode, pageSize)
    if (rows.length > 0) {
      return { reportName, rows }
    }
    errors.push(`${reportName}: 空`)
  }
  throw new Error(`所有报表接口都为空（${errors.join('，')}）`)
}

export interface CompanyReports {
  balance: RawReport
  income: RawReport
  cashflow: RawReport
}

export async function fetchAllReports(aCode: string, pageSize = 8): Promise<CompanyReports> {
  const secucode = toSecucode(aCode)
  const balance = await fetchStatement(BALANCE_REPORTS, secucode, pageSize)
  await sleep(200)
  const income = await fetchStatement(INCOME_REPORTS, secucode, pageSize)
  await sleep(200)
  const cashflow = await fetchStatement(CASHFLOW_REPORTS, secucode, pageSize)
  return { balance, income, cashflow }
}
