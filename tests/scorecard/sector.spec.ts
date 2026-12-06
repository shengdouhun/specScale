import { describe, expect, it } from 'vitest'

import { sectorOf } from '@/core/scorecard/sector'

describe('行业口径', () => {
  it('证监会口径的金融业归为 financial', () => {
    expect(sectorOf('金融业-货币金融服务')).toBe('financial')
    expect(sectorOf('金融业-保险业')).toBe('financial')
    expect(sectorOf('金融业-资本市场服务')).toBe('financial')
  })

  it('简写与一般企业都能识别', () => {
    expect(sectorOf('银行')).toBe('financial')
    expect(sectorOf('制造业-酒、饮料和精制茶制造业')).toBe('general')
    expect(sectorOf('未知')).toBe('general')
  })
})
