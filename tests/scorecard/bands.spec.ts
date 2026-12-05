import { describe, expect, it } from 'vitest'

import { evaluateBands } from '@/core/scorecard/bands'
import type { Band } from '@/core/scorecard/types'

const UP_TO: Band[] = [
  { bound: Number.POSITIVE_INFINITY, score: 0 },
  { bound: 1.5, score: 40 },
  { bound: 0.6, score: 100 },
  { bound: 1.0, score: 70 },
]

const AT_LEAST: Band[] = [
  { bound: Number.NEGATIVE_INFINITY, score: 0 },
  { bound: 0.05, score: 30 },
  { bound: 0.1, score: 60 },
  { bound: 0.15, score: 100 },
]

describe('分档求值', () => {
  it('upTo 按阈值从小到大匹配，顺序错乱也能得到正确结果', () => {
    expect(evaluateBands(0.4, 'upTo', UP_TO)).toBe(100)
    expect(evaluateBands(0.6, 'upTo', UP_TO)).toBe(100)
    expect(evaluateBands(0.9, 'upTo', UP_TO)).toBe(70)
    expect(evaluateBands(9, 'upTo', UP_TO)).toBe(0)
  })

  it('atLeast 按阈值从大到小匹配', () => {
    expect(evaluateBands(0.2, 'atLeast', AT_LEAST)).toBe(100)
    expect(evaluateBands(0.15, 'atLeast', AT_LEAST)).toBe(100)
    expect(evaluateBands(0.12, 'atLeast', AT_LEAST)).toBe(60)
    expect(evaluateBands(-1, 'atLeast', AT_LEAST)).toBe(0)
  })

  it('空分档返回 0', () => {
    expect(evaluateBands(1, 'upTo', [])).toBe(0)
  })
})
