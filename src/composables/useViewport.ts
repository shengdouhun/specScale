import { computed, ref } from 'vue'
import type { ComputedRef } from 'vue'

export const MOBILE_MEDIA_QUERY = '(max-width: 767px)'

const mobileMatch = ref(false)
let mediaQuery: MediaQueryList | null = null

function handleChange(event: MediaQueryListEvent): void {
  mobileMatch.value = event.matches
}

/**
 * 重新对齐当前视口。测试里替换 window.matchMedia 之后需要调用一次。
 */
export function syncViewport(): void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    mobileMatch.value = false
    return
  }
  mediaQuery?.removeEventListener?.('change', handleChange)
  mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY)
  mobileMatch.value = mediaQuery.matches
  mediaQuery.addEventListener?.('change', handleChange)
}

syncViewport()

export interface ViewportState {
  /** 视口低于移动断点。 */
  isMobile: ComputedRef<boolean>
  /** 移动端为只读视图，布局层据此隐藏编辑与写入控件。 */
  isReadonly: ComputedRef<boolean>
}

export function useViewport(): ViewportState {
  return {
    isMobile: computed(() => mobileMatch.value),
    isReadonly: computed(() => mobileMatch.value),
  }
}
