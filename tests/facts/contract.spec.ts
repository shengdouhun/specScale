import { describe, expect, it } from 'vitest'

import { ALL_FACT_IDS } from '@/core/facts/ids'
import { validateFactBase } from '@/core/facts/validate'
import type { FactBase } from '@/core/facts/types'
import { buildFactBase } from './helpers'

const PERIODS = ['2023A', '2024A']

function clone(base: FactBase): FactBase {
  return structuredClone(base)
}

describe('Fact Base 契约校验', () => {
  it('结构完整的 Fact Base 通过校验', () => {
    const issues = validateFactBase(buildFactBase(PERIODS))
    expect(issues).toEqual([])
  })

  it('覆盖全部 31 个字段', () => {
    const base = buildFactBase(PERIODS)
    expect(ALL_FACT_IDS).toHaveLength(31)
    expect(Object.keys(base.facts).sort()).toEqual([...ALL_FACT_IDS].sort())
  })

  it('可信度越界会被指出', () => {
    const base = clone(buildFactBase(PERIODS))
    const series = base.facts['bs.goodwill']
    if (series) series.points[0]!.confidence = 1.4

    const issues = validateFactBase(base)
    expect(issues.some((issue) => issue.path === 'facts.bs.goodwill.points[0].confidence')).toBe(
      true,
    )
  })

  it('值为 null 时可信度必须为 0', () => {
    const base = clone(buildFactBase(PERIODS))
    const series = base.facts['bs.cash']
    if (series) {
      series.points[0]!.value = null
      series.points[0]!.confidence = 0.95
    }

    const issues = validateFactBase(base)
    expect(
      issues.some((issue) => issue.path === 'facts.bs.cash.points[0].confidence'),
    ).toBe(true)
  })

  it('期间必须升序', () => {
    const base = clone(buildFactBase(['2024A', '2023A']))
    const issues = validateFactBase(base)
    expect(issues.some((issue) => issue.path === 'periods')).toBe(true)
  })

  it('所有期间为 null 的字段必须出现在缺失清单', () => {
    const base = clone(buildFactBase(PERIODS))
    base.missing = []
    const issues = validateFactBase(base)
    expect(issues.some((issue) => issue.message.includes('缺失清单'))).toBe(true)
  })

  it('未知字段 id 会被指出', () => {
    const base = clone(buildFactBase(PERIODS))
    const cash = base.facts['bs.cash']
    if (!cash) {
      throw new Error('fixture 缺少 bs.cash')
    }
    base.facts['bs.unknown'] = cash

    const issues = validateFactBase(base)
    expect(issues.some((issue) => issue.path === 'facts.bs.unknown')).toBe(true)
  })
})
