import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import type { RawReport } from '../../scripts/facts/adapters/eastmoney'
import { buildFactBase } from '../../scripts/facts/normalize'

const COMPANY = {
  name: '海螺水泥',
  hkCode: '00914',
  aCode: '600585',
  industry: '建材',
}

function loadFixture(name: string): RawReport {
  const path = resolve(process.cwd(), `tests/facts/fixtures/${name}.json`)
  return JSON.parse(readFileSync(path, 'utf8')) as RawReport
}

const reports = {
  balance: loadFixture('balance'),
  income: loadFixture('income'),
  cashflow: loadFixture('cashflow'),
}

describe('抓取结果规范化', () => {
  it('取三张表都有的年报期间，升序', () => {
    const factBase = buildFactBase(COMPANY, reports, '2026-01-01T00:00:00.000Z')
    expect(factBase.periods).toEqual(['2024A', '2025A'])
  })

  it('上游字段映射到约定的字段 id', () => {
    const factBase = buildFactBase(COMPANY, reports, '2026-01-01T00:00:00.000Z')
    const revenue = factBase.facts['is.revenue']?.points.find((point) => point.period === '2025A')
    const assets = factBase.facts['bs.total_assets']?.points.find(
      (point) => point.period === '2025A',
    )
    expect(revenue?.value).toBe(82532050796)
    expect(assets?.value).toBe(256494726008)
  })

  it('每个取数点都标明来源与已审计可信度', () => {
    const factBase = buildFactBase(COMPANY, reports, '2026-01-01T00:00:00.000Z')
    const series = factBase.facts['is.revenue']
    expect(series).toBeDefined()
    for (const point of series?.points ?? []) {
      expect(point.source).toMatch(/^eastmoney:/)
      expect(point.confidence).toBe(0.95)
    }
  })

  it('派生指标随基础字段一起产出', () => {
    const factBase = buildFactBase(COMPANY, reports, '2026-01-01T00:00:00.000Z')
    const roe = factBase.facts['mk.roe']
    expect(roe?.derived).toBe(true)
    expect(roe?.dependsOn).toEqual(['is.parent_net_profit', 'bs.total_equity'])
    for (const point of roe?.points ?? []) {
      expect(point.value).not.toBeNull()
      expect(point.confidence).toBe(0.95)
    }
  })

  it('制造业公司不缺料，缺失清单为空', () => {
    const factBase = buildFactBase(COMPANY, reports, '2026-01-01T00:00:00.000Z')
    expect(factBase.missing).toEqual([])
  })

  it('数据不足时抛错而不是产出空壳', () => {
    const empty: RawReport = { reportName: 'RPT_F10_FINANCE_GBALANCE', rows: [] }
    expect(() =>
      buildFactBase(COMPANY, { balance: empty, income: empty, cashflow: empty }, 'now'),
    ).toThrow(/没有可对齐的年报期间/)
  })
})
