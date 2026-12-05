import { describe, expect, it } from 'vitest'

import { demoReport } from '@/mocks/demoReport'

describe('演示报告契约', () => {
  it('三位老师各有结论与评分卡', () => {
    expect(demoReport.conclusion.masters).toHaveLength(3)
    expect(demoReport.scorecards).toHaveLength(3)

    const conclusionIds = demoReport.conclusion.masters.map((master) => master.masterId)
    const scorecardIds = demoReport.scorecards.map((card) => card.masterId)
    expect(new Set(scorecardIds)).toEqual(new Set(conclusionIds))
  })

  it('分歧点与评分卡的数字一致', () => {
    expect(demoReport.divergence.length).toBeGreaterThanOrEqual(1)

    for (const point of demoReport.divergence) {
      const scores: number[] = []
      for (const card of demoReport.scorecards) {
        const dimension = card.dimensions.find((item) => item.dimensionId === point.dimensionId)
        expect(dimension, `${card.masterId} 缺少维度 ${point.dimensionId}`).toBeDefined()
        if (dimension) {
          scores.push(dimension.score)
        }
      }

      const expectedSpread = Math.max(...scores) - Math.min(...scores)
      expect(point.spread).toBe(expectedSpread)

      for (const entry of point.masterScores) {
        const card = demoReport.scorecards.find((item) => item.masterId === entry.masterId)
        const dimension = card?.dimensions.find((item) => item.dimensionId === point.dimensionId)
        expect(entry.score).toBe(dimension?.score)
      }
    }
  })

  it('每条辩论都带可指向事实字段的证据引用', () => {
    expect(demoReport.debate.length).toBeGreaterThan(0)

    for (const entry of demoReport.debate) {
      expect(entry.factRefs.length, `${entry.speakerId} 的发言缺少证据`).toBeGreaterThan(0)
      for (const ref of entry.factRefs) {
        expect(ref).toMatch(/^[a-z_]+\.[a-z_]+$/)
      }
    }
  })

  it('辩论只围绕已登记的分歧点展开', () => {
    const known = new Set(demoReport.divergence.map((point) => point.dimensionId))
    for (const entry of demoReport.debate) {
      expect(known.has(entry.divergenceId)).toBe(true)
    }
  })

  it('每条待验证假设都说明了为什么重要', () => {
    expect(demoReport.hypotheses.length).toBeGreaterThan(0)
    for (const hypothesis of demoReport.hypotheses) {
      expect(hypothesis.question.length).toBeGreaterThan(0)
      expect(hypothesis.whyItMatters.length).toBeGreaterThan(0)
    }
  })
})
