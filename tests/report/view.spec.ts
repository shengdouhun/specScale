import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'

import ReportView from '@/views/ReportView.vue'

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/report/:ticker', name: 'report', component: ReportView },
      { path: '/', name: 'workbench', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  return mount(ReportView, { global: { plugins: [createPinia(), router] } })
}

describe('报告页真实数据', () => {
  it('展示真实公司的五个区块', async () => {
    const wrapper = await mountAt('/report/00914')
    const text = wrapper.text()

    expect(text).toContain('海螺水泥')
    expect(text).toContain('结论摘要')
    expect(text).toContain('并排评分卡')
    expect(text).toContain('分歧热力图')
    expect(text).toContain('圆桌辩论')
    expect(text).toContain('待验证假设')
  })

  it('未知代码显示提示并列出可用标的', async () => {
    const wrapper = await mountAt('/report/ZZZZ')
    const text = wrapper.text()

    expect(text).toContain('暂无 ZZZZ 的报告')
    expect(text).toContain('海螺水泥')
  })
})
