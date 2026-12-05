import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

export type ThemePreference = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

/** 与 index.html 内联脚本共用，改动时两边必须同步。 */
export const THEME_STORAGE_KEY = 'specscale.theme'

export interface ThemeOption {
  value: ThemePreference
  label: string
  hint: string
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: 'system', label: '跟随系统', hint: '随系统的浅色 / 深色设置自动切换' },
  { value: 'light', label: '浅色', hint: '始终使用浅色主题' },
  { value: 'dark', label: '深色', hint: '始终使用深色主题' },
]

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark'
}

function readPreference(): ThemePreference {
  if (typeof window === 'undefined') {
    return 'system'
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isThemePreference(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

function readSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export const useThemeStore = defineStore('theme', () => {
  const preference = ref<ThemePreference>(readPreference())
  const systemPrefersDark = ref(readSystemPrefersDark())

  const resolved = computed<ResolvedTheme>(() =>
    preference.value === 'system' ? (systemPrefersDark.value ? 'dark' : 'light') : preference.value,
  )

  function applyToDocument(): void {
    if (typeof document === 'undefined') {
      return
    }
    const root = document.documentElement
    root.dataset.theme = resolved.value
    root.dataset.themePreference = preference.value
  }

  function persist(): void {
    if (typeof window === 'undefined') {
      return
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference.value)
    } catch {
      // 隐私模式等场景下存储不可用，主题仍在本次会话内生效。
    }
  }

  function setPreference(next: ThemePreference): void {
    preference.value = next
    persist()
  }

  function cyclePreference(): void {
    const order: readonly ThemePreference[] = ['system', 'light', 'dark']
    const index = order.indexOf(preference.value)
    const next = order[(index + 1) % order.length]
    if (next) {
      setPreference(next)
    }
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event: MediaQueryListEvent): void => {
      systemPrefersDark.value = event.matches
    }
    query.addEventListener?.('change', onChange)
  }

  watch([resolved, preference], applyToDocument, { immediate: true })

  return {
    preference,
    resolved,
    systemPrefersDark,
    setPreference,
    cyclePreference,
  }
})
