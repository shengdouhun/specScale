import { describe, expect, it } from 'vitest'

import { aggregate } from '@/core/scorecard/aggregate'
import type { NumericPoint } from '@/core/scorecard/aggregate'

function points(values: (number | null)[], periods?: string[]): NumericPoint[] {
  return values.map((value, index) => ({
    period: periods?.[index] ?? `${2021 + index}A`,
    value,
    confidence: 0.95,
  }))
}

describe('聚合函数', () => {
  it('latest 取最后一个非空值', () => {
    expect(aggregate(points([10, 20, null]), 'latest').value).toBe(20)
  })

  it('average 取非空值均值', () => {
    expect(aggregate(points([10, 20, null, 30]), 'average').value).toBe(20)
  })

  it('cagr 按年份间隔计算复合增速', () => {
    const result = aggregate(points([100, 121, 146.41], ['2021A', '2023A', '2025A']), 'cagr')
    expect(result.value).toBeCloseTo(0.1, 4)
  })

  it('cagr 遇到非正数返回 null', () => {
    expect(aggregate(points([-100, 50], ['2021A', '2022A']), 'cagr').value).toBeNull()
  })

  it('stdev 计算样本标准差', () => {
    const result = aggregate(points([10, 20, 30]), 'stdev')
    expect(result.value).toBeCloseTo(10, 6)
  })

  it('全部为空时返回 null 且可信度为 0', () => {
    const result = aggregate(points([null, null]), 'average')
    expect(result.value).toBeNull()
    expect(result.confidence).toBe(0)
  })

  it('可信度取所用点的最小值', () => {
    const list: NumericPoint[] = [
      { period: '2024A', value: 1, confidence: 0.95 },
      { period: '2025A', value: 2, confidence: 0.8 },
    ]
    expect(aggregate(list, 'average').confidence).toBe(0.8)
  })
})
