import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/remote', () => {
  const load = (name: string): unknown =>
    JSON.parse(readFileSync(resolve(process.cwd(), `tests/facts/fixtures/${name}.json`), 'utf8'))
  return {
    isDesktop: () => true,
    searchStock: vi.fn(async () => []),
    fetchCompany: vi.fn(async () => ({ name: '海螺水泥', industry: '建材' })),
    fetchStatements: vi.fn(async () => ({
      balance: load('balance'),
      income: load('income'),
      cashflow: load('cashflow'),
    })),
    fetchAMarket: vi.fn(async () => ({
      aCode: '600585',
      price: 30,
      marketCap: 150_000_000_000,
      pe: 20,
      pb: 1.5,
      currency: 'CNY',
      asOf: '2026-12-06',
      source: 'test:a',
    })),
    fetchMarket: vi.fn(async () => ({
      hkCode: '00914',
      aCode: '600585',
      price: 17,
      marketCap: 89_680_000_000,
      pe: 9.57,
      pb: 0.41,
      currency: 'HKD',
      asOf: '2026-12-06',
      source: 'test',
    })),
  }
})

const { useRuntimeReportStore } = await import('@/stores/runtimeReport')

beforeEach(() => {
  setActivePinia(createPinia())
  window.localStorage.clear()
})

describe('运行时现场报告', () => {
  it('生成报告并缓存到本机', async () => {
    const store = useRuntimeReportStore()
    const report = await store.generate({
      ticker: '00914',
      aCode: '600585',
      hkCode: '00914',
      name: '海螺水泥',
      industry: '建材',
    })

    expect(report.ticker).toBe('00914')
    expect(report.conclusion.masters).toHaveLength(3)
    expect(store.get('00914')?.companyName).toBe('海螺水泥')
    const cached = JSON.parse(window.localStorage.getItem('specscale.runtime.reports') ?? '{}')
    expect(Object.keys(cached)).toContain('00914')
    expect(store.getEvidence('00914')?.market.pb).toBe(0.41)
  })

  it('纯 A 股标的也能生成，标识用 A 股代码', async () => {
    const store = useRuntimeReportStore()
    const report = await store.generate({
      ticker: '600585',
      aCode: '600585',
      name: '海螺水泥',
    })

    expect(report.ticker).toBe('600585')
    expect(store.getEvidence('600585')?.market.currency).toBe('CNY')
  })

  it('清除后本机缓存同步删除', async () => {
    const store = useRuntimeReportStore()
    await store.generate({ ticker: '00914', aCode: '600585', name: '海螺水泥' })
    store.clear('00914')

    expect(store.get('00914')).toBeUndefined()
    const cached = JSON.parse(window.localStorage.getItem('specscale.runtime.reports') ?? '{}')
    expect(Object.keys(cached)).not.toContain('00914')
    expect(store.getEvidence('00914')).toBeUndefined()
  })
})
