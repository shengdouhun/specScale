import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ReportBody from '@/components/report/ReportBody.vue'
import { demoReport } from '@/mocks/demoReport'
import type { ReportDocument } from '@/types/report'

function mountReport(document: ReportDocument) {
  return mount(ReportBody, { props: { document } })
}

describe('报告页五个区块', () => {
  it('演示数据下五个区块全部渲染', () => {
    const wrapper = mountReport(demoReport)
    const text = wrapper.text()

    expect(text).toContain('结论摘要')
    expect(text).toContain('并排评分卡')
    expect(text).toContain('分歧热力图')
    expect(text).toContain('圆桌辩论')
    expect(text).toContain('待验证假设')

    expect(wrapper.findAll('.report-block')).toHaveLength(5)
  })

  it('评分卡展示的数字与演示数据一致', () => {
    const wrapper = mountReport(demoReport)
    const text = wrapper.text()

    expect(text).toContain('置信 94%')
    expect(text).toContain('goodwill-over-30pct')
    expect(text).toContain('证据裁判')
  })

  it('比分差阈值的维度才显示为进入辩论', () => {
    const wrapper = mountReport(demoReport)
    const debated = wrapper.findAll('.heatmap__spread.is-debated')
    const expected = demoReport.divergence.filter((point) => point.spread >= 30)
    expect(debated).toHaveLength(expected.length)
  })

  it('缺少辩论与假设时显示空状态，其余区块照常渲染', () => {
    const wrapper = mountReport({ ...demoReport, debate: [], hypotheses: [] })
    const text = wrapper.text()

    expect(text).toContain('暂无辩论纪要')
    expect(text).toContain('暂无待验证项')

    expect(text).toContain('结论摘要')
    expect(text).toContain('并排评分卡')
    expect(text).toContain('分歧热力图')
    expect(wrapper.findAll('.report-block')).toHaveLength(5)
  })
})
