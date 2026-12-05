import type { Band } from './types'

/**
 * 按方向匹配分档，返回 0-100 的规则分。
 * 配置里的分档顺序不作数，这里按方向重新排序，避免手写顺序错误影响结果。
 */
export function evaluateBands(
  value: number,
  direction: 'upTo' | 'atLeast',
  bands: readonly Band[],
): number {
  if (bands.length === 0) {
    return 0
  }
  const sorted = [...bands].sort((left, right) =>
    direction === 'upTo' ? left.bound - right.bound : right.bound - left.bound,
  )

  for (const band of sorted) {
    const hit = direction === 'upTo' ? value <= band.bound : value >= band.bound
    if (hit) {
      return band.score
    }
  }

  const fallback = sorted[sorted.length - 1]
  return fallback ? fallback.score : 0
}
