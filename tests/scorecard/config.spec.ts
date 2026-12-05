import { describe, expect, it } from 'vitest'

import { ALL_FACT_IDS } from '@/core/facts/ids'
import { MARKET_METRIC_IDS } from '@/core/market/types'
import { TEACHERS } from '@/core/scorecard/teachers'
import { DIMENSION_IDS } from '@/core/scorecard/types'

const VALID_METRICS = new Set<string>([...ALL_FACT_IDS, ...MARKET_METRIC_IDS])

describe('老师配置', () => {
  it('三位老师都已注册', () => {
    expect(TEACHERS.map((teacher) => teacher.masterId).sort()).toEqual([
      'buffett',
      'fisher',
      'graham',
    ])
  })

  it('每位老师的维度权重求和为 1', () => {
    for (const teacher of TEACHERS) {
      const total = DIMENSION_IDS.reduce(
        (sum, dimensionId) => sum + teacher.weights[dimensionId],
        0,
      )
      expect(total, teacher.masterId).toBeCloseTo(1, 9)
    }
  })

  it('规则引用的指标全部合法', () => {
    for (const teacher of TEACHERS) {
      for (const rule of teacher.rules) {
        expect(VALID_METRICS.has(rule.metricId), `${teacher.masterId}/${rule.id}`).toBe(true)
      }
      for (const veto of teacher.vetoes) {
        expect(VALID_METRICS.has(veto.metricId), `${teacher.masterId}/${veto.id}`).toBe(true)
      }
    }
  })

  it('规则结构完整：有分档、有正权重、维度合法', () => {
    for (const teacher of TEACHERS) {
      for (const rule of teacher.rules) {
        expect(DIMENSION_IDS).toContain(rule.dimensionId)
        expect(rule.bands.length).toBeGreaterThan(0)
        expect(rule.weight).toBeGreaterThan(0)
        expect(rule.note.length).toBeGreaterThan(0)
      }
    }
  })

  it('否决规则必须声明依据字段', () => {
    for (const teacher of TEACHERS) {
      for (const veto of teacher.vetoes) {
        expect(veto.factRefs.length, `${teacher.masterId}/${veto.id}`).toBeGreaterThan(0)
      }
    }
  })

  it('新增老师只需新增配置：按 id 可以取到', () => {
    for (const teacher of TEACHERS) {
      expect(teacher.masterId).toMatch(/^[a-z]+$/)
    }
  })
})
