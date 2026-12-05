import type { Sector } from './types'

const FINANCIAL_INDUSTRIES = new Set(['银行', '保险', '证券'])

/** 行业名 → 评分口径。未知行业按一般企业处理。 */
export function sectorOf(industry: string): Sector {
  return FINANCIAL_INDUSTRIES.has(industry) ? 'financial' : 'general'
}
