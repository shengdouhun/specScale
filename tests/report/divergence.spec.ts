import { describe, expect, it } from 'vitest'

import { detectDivergence } from '@/core/report/divergence'
import type { MasterScorecard } from '@/types/report'

function card(masterId: string, scores: Record<string, number>): MasterScorecard {
  return {
    masterId,
    dimensions: Object.entries(scores).map(([dimensionId, score]) => ({
      dimensionId,
      score,
      confidence: 0.95,
      factRefs: ['bs.total_assets'],
    })),
    vetoes: [],
  }
}

describe('分歧检测', () => {
  it('三位老师分差达到阈值即成为分歧点', () => {
    const points = detectDivergence([
      card('graham', { 'asset-discount': 88 }),
      card('buffett', { 'asset-discount': 46 }),
      card('fisher', { 'asset-discount': 28 }),
    ])
    expect(points).toHaveLength(1)
    expect(points[0]?.spread).toBe(60)
    expect(points[0]?.masterScores[0]?.masterId).toBe('graham')
  })

  it('分差小于阈值不产生分歧点', () => {
    const points = detectDivergence([
      card('graham', { moat: 60 }),
      card('buffett', { moat: 70 }),
    ])
    expect(points).toEqual([])
  })

  it('只有一位老师有分数时不比较', () => {
    const points = detectDivergence([
      card('graham', { moat: 10 }),
      card('buffett', { growth: 90 }),
    ])
    expect(points).toEqual([])
  })

  it('按分差降序，最多三个', () => {
    const points = detectDivergence([
      card('graham', { 'asset-discount': 90, moat: 80, growth: 70, management: 60, price: 50 }),
      card('fisher', { 'asset-discount': 10, moat: 10, growth: 10, management: 10, price: 10 }),
    ])
    expect(points).toHaveLength(3)
    expect(points.map((point) => point.spread)).toEqual([80, 70, 60])
  })
})
