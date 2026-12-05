import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { buildHypotheses } from '@/core/report/hypotheses'
import { buildSummary } from '@/core/report/summary'
import { composeReport } from '@/core/report/compose'
import type { FactBase } from '@/core/facts/types'
import type { MarketSnapshot } from '@/core/market/types'
import type { ScoredCompany } from '@/core/scorecard/assemble'
import type { MasterScorecard } from '@/types/report'

function read<T>(path: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8')) as T
}

const facts = read<FactBase>('data/facts/600585.json')
const scored = read<ScoredCompany>('data/scores/600585.json')
const market = read<MarketSnapshot>('data/market/00914.json')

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

describe('待验证假设', () => {
  it('缺失字段会生成对应问题', () => {
    const hypotheses = buildHypotheses([card('graham', { moat: 60 })], [
      'mk.goodwill_to_equity',
      'mk.rd_to_revenue',
    ])
    expect(hypotheses.length).toBeGreaterThanOrEqual(2)
    expect(hypotheses[0]?.question).toContain('商誉/净资产')
  })

  it('没有缺失字段时至少给出最弱维度的问题', () => {
    const hypotheses = buildHypotheses(
      [card('graham', { moat: 80, growth: 10 }), card('fisher', { moat: 70, growth: 30 })],
      [],
    )
    expect(hypotheses).toHaveLength(1)
    expect(hypotheses[0]?.question).toContain('成长质量')
  })

  it('重复生成顺序稳定', () => {
    const first = buildHypotheses(scored.scorecards, scored.missingInputs)
    const second = buildHypotheses(scored.scorecards, scored.missingInputs)
    expect(JSON.stringify(first)).toBe(JSON.stringify(second))
  })
})

describe('结论摘要', () => {
  it('包含通过/观察/否决计数与分歧点', () => {
    const report = composeReport(facts, scored, market)
    const summary = report.conclusion.summary
    expect(summary).toContain('海螺水泥')
    expect(summary).toMatch(/\d 位通过/)
  })

  it('两次生成完全一致', () => {
    const first = composeReport(facts, scored, market).conclusion.summary
    const second = composeReport(facts, scored, market).conclusion.summary
    expect(first).toBe(second)
  })

  it('证据不足时明确说明，而不是给买入倾向', () => {
    const insufficient = {
      ...scored,
      masters: scored.masters.map((master) => ({
        ...master,
        verdict: 'insufficient-data' as const,
      })),
    }
    const summary = buildSummary('测试', insufficient.masters, [], scored.scorecards)
    expect(summary).toContain('证据不足')
    expect(summary).not.toContain('通过')
  })
})

describe('报告组合', () => {
  it('五个部分齐全，辩论为空', () => {
    const report = composeReport(facts, scored, market)
    expect(report.ticker).toBe('00914')
    expect(report.conclusion.masters).toHaveLength(3)
    expect(report.scorecards).toHaveLength(3)
    expect(Array.isArray(report.divergence)).toBe(true)
    expect(report.debate).toEqual([])
    expect(report.hypotheses.length).toBeGreaterThan(0)
  })

  it('分歧点与评分卡自洽', () => {
    const report = composeReport(facts, scored, market)
    for (const point of report.divergence) {
      const scores = report.scorecards
        .map((cardItem) => cardItem.dimensions.find((d) => d.dimensionId === point.dimensionId))
        .filter((dimension): dimension is NonNullable<typeof dimension> => Boolean(dimension))
        .map((dimension) => dimension.score)
      expect(point.spread).toBe(Math.max(...scores) - Math.min(...scores))
    }
  })

  it('同一输入两次组合结果完全一致', () => {
    const first = composeReport(facts, scored, market)
    const second = composeReport(facts, scored, market)
    expect(JSON.stringify(first)).toBe(JSON.stringify(second))
  })
})
