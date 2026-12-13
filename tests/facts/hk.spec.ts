import { describe, expect, it } from 'vitest'

import { buildHkFactBase } from '@/core/facts/hk'
import type { HkCompanyReports } from '@/core/facts/hk'

function row(code: string, name: string, amount: number | null, date = '2025-12-31 00:00:00') {
  return {
    REPORT_DATE: date,
    FISCAL_YEAR: 2025,
    STD_ITEM_CODE: code,
    ITEM_NAME: name,
    AMOUNT: amount,
    CURRENCY: '人民币',
  }
}

const reports: HkCompanyReports = {
  balance: {
    reportName: 'RPT_HKF10_FN_BALANCE',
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
      { ...row('003999', '经营业务现金净额', 90), ITEM_NAME: undefined, STD_ITEM_NAME: '经营业务现金净额' },
      { ...row('005005', '购建固定资产', -40), ITEM_NAME: undefined, STD_ITEM_NAME: '购建固定资产' },
      { ...row('005007', '购建无形资产', -10), ITEM_NAME: undefined, STD_ITEM_NAME: '购建无形资产' },
    ],
  },
}

const company = { name: '测试港股', hkCode: '09999', industry: '软件' }

describe('港股报表适配', () => {
  it('按科目代码映射到统一字段', () => {
    const fb = buildHkFactBase(company, reports, 'now')
    expect(fb.facts['bs.total_assets']?.points[0]?.value).toBe(1000)
    expect(fb.facts['is.revenue']?.points[0]?.value).toBe(500)
    expect(fb.facts['is.rd_expense']?.points[0]?.value).toBe(25)
  })

  it('资本开支取两项之和的绝对值', () => {
    const fb = buildHkFactBase(company, reports, 'now')
    expect(fb.facts['cf.capex']?.points[0]?.value).toBe(50)
  })

  it('标注 IFRS 与报表实际币种', () => {
    const fb = buildHkFactBase(company, reports, 'now')
    expect(fb.accountingStandard).toBe('IFRS')
    expect(fb.currency).toBe('CNY')
  })

  it('期间按财年组织', () => {
    const fb = buildHkFactBase(company, reports, 'now')
    expect(fb.periods).toEqual(['2025A'])
  })

  it('未映射字段进入缺失清单', () => {
    const fb = buildHkFactBase(company, reports, 'now')
    expect(fb.missing).toContain('bs.goodwill')
  })
})
