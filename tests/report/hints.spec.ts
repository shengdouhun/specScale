import { describe, expect, it } from 'vitest'

import { buildReportHints } from '@/core/report/hints'

describe('报告提示', () => {
  it('行业未知时给出提示', () => {
    const hints = buildReportHints('未知', 'CNY')
    expect(hints.map((hint) => hint.id)).toContain('industry')
  })

  it('按币种给出估值口径', () => {
    expect(buildReportHints('制造业', 'CNY').some((hint) => hint.text.includes('A 股'))).toBe(true)
    expect(buildReportHints('制造业', 'HKD').some((hint) => hint.text.includes('H 股'))).toBe(true)
  })

  it('没有币种时不产生估值提示，行业缺失仍提示', () => {
    const hints = buildReportHints(undefined, undefined)
    expect(hints.map((hint) => hint.id)).toEqual(['industry'])
  })
})
