import { DIMENSION_LABELS } from '@/constants/labels'
import type { FactBase } from '../facts/types'
import type { MarketSnapshot } from '../market/types'
import { isMarketMetricId } from '../market/types'
import { aggregate } from './aggregate'
import type { NumericPoint } from './aggregate'
import { evaluateBands } from './bands'
import { sectorOf } from './sector'
import type {
  DimensionOutcome,
  IndustryScope,
  MetricId,
  Rule,
  RuleOutcome,
  ScorecardOutcome,
  Sector,
  TeacherConfig,
  VetoOutcome,
} from './types'
import { DIMENSION_IDS } from './types'
import type { Verdict } from '../../types/report'

/** 行情数据的可信度：价格可核，但时点敏感，略低于已审计年报。 */
const MARKET_CONFIDENCE = 0.9

function applies(scope: IndustryScope, sector: Sector): boolean {
  return scope === 'all' || scope === sector
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/** 把指标解析成统一的点序列：财报取快照，行情取单个时点。 */
export function metricPoints(
  metricId: MetricId,
  factBase: FactBase,
  market: MarketSnapshot,
): NumericPoint[] {
  if (isMarketMetricId(metricId)) {
    const value =
      metricId === 'market.pb'
        ? market.pb
        : metricId === 'market.pe'
          ? market.pe
          : market.price
    const period = `${market.asOf.slice(0, 4)}A`
    return [{ period, value, confidence: value === null ? 0 : MARKET_CONFIDENCE }]
  }

  const series = factBase.facts[metricId]
  if (!series) {
    return []
  }
  return series.points.map((point) => ({
    period: point.period,
    value: point.value,
    confidence: point.confidence,
  }))
}

function evaluateDimensions(
  config: TeacherConfig,
  factBase: FactBase,
  market: MarketSnapshot,
  sector: Sector,
  missing: Set<string>,
): DimensionOutcome[] {
  const dimensions: DimensionOutcome[] = []

  for (const dimensionId of DIMENSION_IDS) {
    const rules = config.rules.filter(
      (rule) => rule.dimensionId === dimensionId && applies(rule.industries, sector),
    )
    if (rules.length === 0) {
      continue
    }

    const scored: { rule: Rule; outcome: RuleOutcome }[] = []

    for (const rule of rules) {
      const aggregated = aggregate(
        metricPoints(rule.metricId, factBase, market),
        rule.aggregate,
      )
      if (aggregated.value === null) {
        missing.add(rule.metricId)
        continue
      }
      scored.push({
        rule,
        outcome: {
          ruleId: rule.id,
          metricId: rule.metricId,
          value: aggregated.value,
          score: evaluateBands(aggregated.value, rule.direction, rule.bands),
          confidence: aggregated.confidence,
        },
      })
    }

    if (scored.length === 0) {
      continue
    }

    const totalWeight = scored.reduce((total, item) => total + item.rule.weight, 0)
    const weighted = scored.reduce(
      (total, item) => total + item.outcome.score * item.rule.weight,
      0,
    )

    dimensions.push({
      dimensionId,
      score: Math.round(weighted / totalWeight),
      confidence: round2(Math.min(...scored.map((item) => item.outcome.confidence))),
      factRefs: [...new Set(scored.map((item) => item.outcome.metricId))].sort(),
      rules: scored.map((item) => item.outcome),
    })
  }

  return dimensions
}

function evaluateVetoes(
  config: TeacherConfig,
  factBase: FactBase,
  market: MarketSnapshot,
  sector: Sector,
): VetoOutcome[] {
  const outcomes: VetoOutcome[] = []

  for (const veto of config.vetoes) {
    if (!applies(veto.industries, sector)) {
      continue
    }
    const aggregated = aggregate(
      metricPoints(veto.metricId, factBase, market),
      veto.aggregate,
    )
    if (aggregated.value === null) {
      // 数据缺失不等于触发否决，只是无法判断
      continue
    }
    const triggered =
      veto.operator === 'gt'
        ? aggregated.value > veto.threshold
        : aggregated.value < veto.threshold
    outcomes.push({
      ruleId: veto.id,
      triggered,
      ...(veto.factRefs[0] ? { factRef: veto.factRefs[0] } : {}),
    })
  }

  return outcomes
}

function describe(
  verdict: Verdict,
  composite: number | null,
  dimensions: DimensionOutcome[],
  missing: string[],
  vetoes: VetoOutcome[],
): string {
  if (verdict === 'insufficient-data') {
    const preview = missing.slice(0, 3).join('、')
    return preview ? `证据不足：缺 ${preview}` : '证据不足：缺少价格或关键字段'
  }

  const veto = vetoes.find((item) => item.triggered)
  if (verdict === 'reject' && veto) {
    return `触发否决：${veto.ruleId}`
  }

  if (composite === null || dimensions.length === 0) {
    return '证据不足：没有可用维度'
  }

  const sorted = [...dimensions].sort((left, right) => right.score - left.score)
  const best = sorted[0]
  const worst = sorted[sorted.length - 1]
  const bestLabel = best ? (DIMENSION_LABELS[best.dimensionId] ?? best.dimensionId) : ''
  const worstLabel = worst ? (DIMENSION_LABELS[worst.dimensionId] ?? worst.dimensionId) : ''
  return `综合 ${composite.toFixed(1)}；最强 ${bestLabel} ${best?.score ?? 0}，最弱 ${worstLabel} ${worst?.score ?? 0}`
}

/**
 * 对一只标的执行一位老师的评分。纯函数：只读输入，不产生副作用。
 */
export function evaluateTeacher(
  config: TeacherConfig,
  factBase: FactBase,
  market: MarketSnapshot,
): ScorecardOutcome {
  const sector = sectorOf(factBase.company.industry)
  const missing = new Set<string>()
  const dimensions = evaluateDimensions(config, factBase, market, sector, missing)
  const vetoes = evaluateVetoes(config, factBase, market, sector)

  const availableWeight = dimensions.reduce(
    (total, dimension) => total + config.weights[dimension.dimensionId],
    0,
  )
  const weightedScore = dimensions.reduce(
    (total, dimension) => total + dimension.score * config.weights[dimension.dimensionId],
    0,
  )
  const composite = availableWeight > 0 ? weightedScore / availableWeight : null

  const hasPrice = dimensions.some((dimension) => dimension.dimensionId === 'price')
  const hasVeto = vetoes.some((veto) => veto.triggered)

  let verdict: Verdict
  if (hasVeto) {
    verdict = 'reject'
  } else if (availableWeight < 0.6) {
    verdict = 'insufficient-data'
  } else if (config.requiresPrice && !hasPrice) {
    verdict = 'insufficient-data'
  } else if (composite === null) {
    verdict = 'insufficient-data'
  } else if (composite >= config.passThreshold) {
    verdict = 'pass'
  } else if (composite >= config.watchThreshold) {
    verdict = 'watch'
  } else {
    verdict = 'reject'
  }

  const finalComposite =
    verdict === 'insufficient-data' || composite === null ? null : round2(composite)

  const confidence =
    dimensions.length > 0
      ? round2(Math.min(...dimensions.map((dimension) => dimension.confidence)))
      : 0

  return {
    masterId: config.masterId,
    verdict,
    composite: finalComposite,
    confidence,
    dimensions,
    vetoes,
    missingInputs: [...missing].sort(),
    oneLiner: describe(verdict, finalComposite, dimensions, [...missing].sort(), vetoes),
  }
}

