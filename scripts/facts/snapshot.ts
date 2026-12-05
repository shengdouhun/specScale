import type { FactBase, FactSeries } from '../../src/core/facts/types'

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits))
}

function canonicalSeries(series: FactSeries): FactSeries {
  const digits = series.unit === 'CNY' ? 4 : 6
  return {
    unit: series.unit,
    derived: series.derived,
    dependsOn: [...series.dependsOn].sort(),
    points: series.points.map((point) => ({
      period: point.period,
      value: point.value === null ? null : round(point.value, digits),
      source: point.source,
      confidence: point.confidence,
    })),
  }
}

/**
 * 确定性序列化：字段字典序、期间升序、数字定长取舍。
 * 同一份上游数据抓两次，除 meta.fetchedAt 外应当逐字节一致。
 */
export function serializeFactBase(factBase: FactBase): string {
  const facts: Record<string, FactSeries> = {}
  for (const id of Object.keys(factBase.facts).sort()) {
    const series = factBase.facts[id]
    if (series) {
      facts[id] = canonicalSeries(series)
    }
  }

  const ordered = {
    schemaVersion: factBase.schemaVersion,
    company: {
      name: factBase.company.name,
      hkCode: factBase.company.hkCode,
      aCode: factBase.company.aCode,
      industry: factBase.company.industry,
    },
    accountingStandard: factBase.accountingStandard,
    currency: factBase.currency,
    periods: [...factBase.periods],
    facts,
    missing: [...factBase.missing].sort(),
    meta: {
      adapter: factBase.meta.adapter,
      fetchedAt: factBase.meta.fetchedAt,
    },
  }

  return `${JSON.stringify(ordered, null, 2)}\n`
}
