import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import { THEME_STORAGE_KEY, useThemeStore } from '@/stores/theme'
import SettingsView from '@/views/SettingsView.vue'

import { setViewportWidth } from './helpers/viewport'

describe('移动端只读视图', () => {
  it('窄屏下设置页不出现可编辑控件', () => {
    setViewportWidth(375)
    const wrapper = mount(SettingsView, { global: { plugins: [createPinia()] } })

    expect(wrapper.findAll('input')).toHaveLength(0)
    expect(wrapper.findAll('select')).toHaveLength(0)
    expect(wrapper.findAll('textarea')).toHaveLength(0)
    expect(wrapper.text()).toContain('只读视图')
  })

  it('宽屏下提供三态主题选择器', () => {
    setViewportWidth(1280)
    const wrapper = mount(SettingsView, { global: { plugins: [createPinia()] } })

    expect(wrapper.findAll('input[type="radio"]')).toHaveLength(3)
    expect(wrapper.text()).not.toContain('只读视图')
  })
})

describe('主题偏好', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('写入本地存储并即时应用到根节点', async () => {
    const theme = useThemeStore()
    theme.setPreference('dark')
    await nextTick()

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('重新创建 store 后沿用上次选择', () => {
    const first = useThemeStore()
    first.setPreference('light')

    setActivePinia(createPinia())
    const second = useThemeStore()
    expect(second.preference).toBe('light')
    expect(second.resolved).toBe('light')
  })
})
