import type { DivergencePoint, MasterScorecard } from '@/types/report'

/** 分差达到该值即认为存在实质分歧，与报告页展示口径保持一致。 */
export const DIVERGENCE_THRESHOLD = 30

/** 最多展示的分歧点数量 */
export const MAX_DIVERGENCE = 3

/**
 * 在维度层面比较各位老师。
 * 只比较有分数的老师；不足两位时不产生分歧点，避免把「没打分」当成 0 分。
 */
export function detectDivergence(
  scorecards: readonly MasterScorecard[],
  threshold = DIVERGENCE_THRESHOLD,
): DivergencePoint[] {
  const byDimension = new Map<string, { masterId: string; score: number }[]>()

  for (const card of scorecards) {
    for (const dimension of card.dimensions) {
      const list = byDimension.get(dimension.dimensionId) ?? []
      list.push({ masterId: card.masterId, score: dimension.score })
      byDimension.set(dimension.dimensionId, list)
    }
  }

  const points: DivergencePoint[] = []

  for (const [dimensionId, scores] of byDimension) {
    if (scores.length < 2) {
      continue
    }
    const values = scores.map((item) => item.score)
    const spread = Math.max(...values) - Math.min(...values)
    if (spread < threshold) {
      continue
    }
    points.push({
      dimensionId,
      spread,
      masterScores: [...scores].sort((left, right) => right.score - left.score),
    })
  }

  return points
    .sort(
      (left, right) =>
        right.spread - left.spread || left.dimensionId.localeCompare(right.dimensionId),
    )
    .slice(0, MAX_DIVERGENCE)
}
