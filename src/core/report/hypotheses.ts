import { dimensionLabel } from '@/constants/labels'
import { factLabel } from '@/core/facts/ids'
import type { Hypothesis, MasterScorecard } from '@/types/report'

const MAX_MISSING = 2
const MAX_TOTAL = 3

interface DimensionAverage {
  dimensionId: string
  average: number
  count: number
}

/** 跨老师计算每个维度的平均分，只统计有该维度分数的老师。 */
export function dimensionAverages(
  scorecards: readonly MasterScorecard[],
): DimensionAverage[] {
  const buckets = new Map<string, number[]>()

  for (const card of scorecards) {
    for (const dimension of card.dimensions) {
      const list = buckets.get(dimension.dimensionId) ?? []
      list.push(dimension.score)
      buckets.set(dimension.dimensionId, list)
    }
  }

  return [...buckets.entries()]
    .map(([dimensionId, scores]) => ({
      dimensionId,
      average: scores.reduce((sum, score) => sum + score, 0) / scores.length,
      count: scores.length,
    }))
    .sort((left, right) => left.average - right.average)
}

/**
 * 生成待验证问题：先补缺失字段，再看最弱维度。
 * 顺序稳定，同一输入两次生成结果一致。
 */
export function buildHypotheses(
  scorecards: readonly MasterScorecard[],
  missingInputs: readonly string[],
): Hypothesis[] {
  const hypotheses: Hypothesis[] = []
  let index = 1

  for (const metricId of [...new Set(missingInputs)].sort().slice(0, MAX_MISSING)) {
    hypotheses.push({
      id: `H${index}`,
      question: `「${factLabel(metricId)}」缺失，能否从年报附注或公告中补齐？`,
      whyItMatters: '缺这个字段时，依赖它的评分规则会被整条跳过，结论会偏向信息更全的老师。',
    })
    index += 1
  }

  const weakest = dimensionAverages(scorecards)[0]
  if (weakest && hypotheses.length < MAX_TOTAL) {
    hypotheses.push({
      id: `H${index}`,
      question: `「${dimensionLabel(weakest.dimensionId)}」平均只有 ${Math.round(weakest.average)} 分，是行业属性还是公司问题？`,
      whyItMatters: '如果属于行业属性，应调整该维度权重；如果是个股问题，它就是这家公司的核心风险。',
    })
  }

  return hypotheses
}
