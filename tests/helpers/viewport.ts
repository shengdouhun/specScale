import { syncViewport } from '@/composables/useViewport'

let viewportWidth = 1280

/** 测试里模拟视口宽度；`useViewport` 通过 matchMedia 读取，改完需要重新同步。 */
export function setViewportWidth(width: number): void {
  viewportWidth = width
  syncViewport()
}

export function resetViewport(): void {
  viewportWidth = 1280
  syncViewport()
}

/** jsdom 不实现 matchMedia，这里按 max-width 查询给出最小可用实现。 */
export function installMatchMedia(): void {
  window.matchMedia = ((query: string): MediaQueryList => {
    const maxWidth = /max-width:\s*(\d+)px/.exec(query)
    const matches = maxWidth ? viewportWidth <= Number(maxWidth[1]) : false
    const mediaQueryList = {
      matches,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }
    return mediaQueryList as unknown as MediaQueryList
  }) as typeof window.matchMedia
}
