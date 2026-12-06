import type { ReportDocument } from '@/types/report'
import universe from '../../data/universe.json'

/**
 * 报告在构建期生成，通过 Vite 的 glob 打进包里。
 * 这样 Tauri 与 PWA 断网也能打开，不需要运行时请求。
 */
const modules = import.meta.glob('../../data/reports/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, ReportDocument>

export const REPORTS: ReportDocument[] = Object.entries(modules)
  .filter(([path]) => !path.endsWith('_failures.json'))
  .map(([, report]) => report)
  .sort((left, right) => left.ticker.localeCompare(right.ticker))

export interface ReportIndexEntry {
  ticker: string
  companyName: string
  asOf: string
}

export const REPORT_INDEX: ReportIndexEntry[] = REPORTS.map((report) => ({
  ticker: report.ticker,
  companyName: report.companyName,
  asOf: report.asOf,
}))

export function findReport(ticker: string): ReportDocument | undefined {
  return REPORTS.find((report) => report.ticker === ticker)
}

export interface CatalogEntry {
  name: string
  hkCode: string
  aCode: string
  industry: string
  hasReport: boolean
}

/** 标的池 + 是否已有报告，工作台据此决定哪些可以点进去。 */
export const CATALOG: CatalogEntry[] = universe.map((entry) => ({
  name: entry.name,
  hkCode: entry.hkCode,
  aCode: entry.aCode,
  industry: entry.industry,
  hasReport: Boolean(findReport(entry.hkCode)),
}))

/** 按名称或代码过滤有报告的标的。空关键词返回全部。 */
export function searchCatalog(query: string): CatalogEntry[] {
  const keyword = query.trim().toLowerCase()
  const pool = CATALOG.filter((entry) => entry.hasReport)
  if (!keyword) return pool
  return pool.filter(
    (entry) =>
      entry.name.toLowerCase().includes(keyword) ||
      entry.hkCode.includes(keyword) ||
      entry.aCode.includes(keyword),
  )
}
