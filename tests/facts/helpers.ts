import type { FactBase, FactSeries } from '@/core/facts/types'
import { deriveFacts } from '@/core/facts/derive'
import { BASE_FACT_IDS, FACT_SPECS, isDerivedFactId } from '@/core/facts/ids'
import type { BaseFactId, FactId } from '@/core/facts/ids'

export type ValueOverrides = Partial<Record<BaseFactId, (number | null)[]>>

/** 构造一份结构合法的 Fact Base，用于契约测试。 */
export function buildFactBase(
  periods: string[],
  overrides: ValueOverrides = {},
  sources: Partial<Record<BaseFactId, number>> = {},
): FactBase {
  const facts: Record<string, FactSeries> = {}

  for (const id of BASE_FACT_IDS) {
    const values = overrides[id] ?? periods.map(() => 100)
    const confidence = sources[id] ?? 0.95
    facts[id] = {
      unit: FACT_SPECS[id].unit,
      derived: false,
      dependsOn: [],
      points: periods.map((period, index) => {
        const value = values[index] ?? null
        return {
          period,
          value,
          source: 'test:fixture',
          confidence: value === null ? 0 : confidence,
        }
      }),
    }
  }

  const derived = deriveFacts(facts, periods)
  Object.assign(facts, derived)

  const missing = (Object.keys(facts) as FactId[])
    .filter((id) => facts[id]?.points.every((point) => point.value === null))
    .sort()

  return {
    schemaVersion: 1,
    company: {
      name: '测试公司',
      hkCode: '09999',
      aCode: '600000',
      industry: '测试',
    },
    accountingStandard: 'CAS',
    currency: 'CNY',
    periods,
    facts,
    missing,
    meta: { adapter: 'test', fetchedAt: '2026-01-01T00:00:00.000Z' },
  }
}

export function withValues(
  periods: string[],
  values: number[],
  confidence = 0.95,
): FactSeries {
  return {
    unit: 'CNY',
    derived: false,
    dependsOn: [],
    points: periods.map((period, index) => ({
      period,
      value: values[index] ?? null,
      source: 'test:fixture',
      confidence,
    })),
  }
}

export { isDerivedFactId }
