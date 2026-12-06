import type { Sector } from './types'

const FINANCIAL_HINTS = ['银行', '保险', '证券', '金融', '资本市场']

/**
 * 行业名 → 评分口径。
 * 既接受「银行」这种简写，也接受证监会口径的「金融业-货币金融服务」。
 * 未知行业按一般企业处理。
 */
export function sectorOf(industry: string): Sector {
  return FINANCIAL_HINTS.some((hint) => industry.includes(hint)) ? 'financial' : 'general'
}
