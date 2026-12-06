import { describe, expect, it } from 'vitest'

import { searchCatalog } from '@/data/reports'

describe('标的搜索', () => {
  it('空关键词返回全部有报告的标的', () => {
    expect(searchCatalog('').length).toBe(24)
  })

  it('按中文名匹配', () => {
    const hit = searchCatalog('平安')
    expect(hit.map((entry) => entry.name)).toContain('中国平安')
  })

  it('按港股代码匹配', () => {
    const hit = searchCatalog('00914')
    expect(hit).toHaveLength(1)
    expect(hit[0]?.name).toBe('海螺水泥')
  })

  it('按 A 股代码匹配', () => {
    const hit = searchCatalog('601318')
    expect(hit[0]?.name).toBe('中国平安')
  })

  it('无匹配返回空数组', () => {
    expect(searchCatalog('不存在的公司')).toEqual([])
  })
})
