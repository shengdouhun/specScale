import { dimensionLabel } from '@/constants/labels'
import type { DivergencePoint, MasterScorecard, MasterVerdict } from '@/types/report'
import { dimensionAverages } from './hypotheses'

const VERDICT_ORDER = ['pass', 'watch', 'reject', 'insufficient-data'] as const

function countVerdicts(verdicts: readonly MasterVerdict[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const verdict of verdicts) {
    counts[verdict.verdict] = (counts[verdict.verdict] ?? 0) + 1
  }
  return counts
}

/**
 * 确定性摘要：不调用模型，不引入随机数。
 */
export function buildSummary(
  companyName: string,
  verdicts: readonly MasterVerdict[],
  divergence: readonly DivergencePoint[],
  scorecards: readonly MasterScorecard[],
): string {
  const counts = countVerdicts(verdicts)
  const insufficient = counts['insufficient-data'] ?? 0

  if (insufficient > 0) {
    const names = verdicts
      .filter((verdict) => verdict.verdict === 'insufficient-data')
      .map((verdict) => verdict.masterId)
      .join('、')
    return `${companyName}：证据不足，${names} 无法给出结论。补齐缺失字段后再判断，比现在给一个分数更诚实。`
  }

  const pass = counts.pass ?? 0
  const watch = counts.watch ?? 0
  const reject = counts.reject ?? 0

  const parts = [`${companyName}：${pass} 位通过、${watch} 位观察、${reject} 位否决。`]

  const top = divergence[0]
  if (top) {
    const spread = top.spread
    parts.push(`分歧集中在「${dimensionLabel(top.dimensionId)}」，分差 ${spread}。`)
  } else {
    parts.push('三位老师在这一组数据上没有明显分歧。')
  }

  const weakest = dimensionAverages(scorecards)[0]
  if (weakest) {
    parts.push(
      `最弱维度是「${dimensionLabel(weakest.dimensionId)}」，平均 ${Math.round(weakest.average)} 分。`,
    )
  }

  return parts.join('')
}

export { VERDICT_ORDER }
