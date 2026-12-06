export interface ReportHint {
  id: 'industry' | 'price'
  text: string
}

/**
 * 从运行时证据派生页面提示。
 * 打包报告没有证据，传 undefined 即可得到空数组。
 */
export function buildReportHints(
  industry?: string,
  currency?: 'HKD' | 'CNY',
): ReportHint[] {
  const hints: ReportHint[] = []

  if (!industry || industry === '未知') {
    hints.push({ id: 'industry', text: '行业未知，按一般企业口径计算，结论仅供参考' })
  }

  if (currency === 'CNY') {
    hints.push({ id: 'price', text: '估值按 A 股价格' })
  } else if (currency === 'HKD') {
    hints.push({ id: 'price', text: '估值按 H 股价格' })
  }

  return hints
}
