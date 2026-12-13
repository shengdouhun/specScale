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
    fetchHkStatements: vi.fn(async () => {
      const row = (code: string, name: string, amount: number) => ({
        REPORT_DATE: '2025-12-31 00:00:00',
        FISCAL_YEAR: 2025,
        STD_ITEM_CODE: code,
        ITEM_NAME: name,
        AMOUNT: amount,
        CURRENCY: '人民币',
      })
      return {
        balance: {
          reportName: 'RPT_HKF10_FN_BALANCE',
          monthly: false,
          rows: [
            row('004009999', '总资产', 1000),
            row('004025999', '总负债', 600),
            row('004036999', '总权益', 400),
            row('004002010', '现金及等价物', 100),
            row('004002001', '存货', 50),
            row('004002003', '应收帐款', 80),
            row('004001002', '物业厂房及设备', 200),
          ],
        },
        income: {
          reportName: 'RPT_HKF10_FN_INCOME',
          rows: [
            row('004001001', '营业额', 500),
            row('004005002', '销售成本', 300),
            row('004010999', '经营溢利', 80),
            row('004011999', '除税前溢利', 70),
            row('004012001', '税项', 10),
            row('004012999', '除税后溢利', 60),
            row('004025002', '股东应占溢利', 58),
            row('004010010', '研发费用', 25),
          ],
        },
        cashflow: {
          reportName: 'RPT_HKF10_FN_CASHFLOW_PC',
          rows: [
            row('003999', '经营业务现金净额', 90),
            row('005005', '购建固定资产', -40),
            row('005007', '购建无形资产', -10),
          ],
        },
      }
    }),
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

  it('纯港股标的走港股报表，标注 IFRS', async () => {
    const store = useRuntimeReportStore()
    const report = await store.generate({ ticker: '03690', hkCode: '03690', name: '美团-W' })

    expect(report.ticker).toBe('03690')
    expect(store.getEvidence('03690')?.facts.accountingStandard).toBe('IFRS')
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
