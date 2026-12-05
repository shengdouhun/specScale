import type { FactBase } from '../facts/types'
import type { MarketSnapshot } from '../market/types'
import type { MasterScorecard, MasterVerdict } from '../../types/report'
import type { ScorecardOutcome } from './types'

export interface ScoredCompany {
  schemaVersion: 1
  ticker: string
  companyName: string
  /** 行情日期：评分结论依赖价格，所以以价格时点为准 */
  asOf: string
  masters: MasterVerdict[]
  scorecards: MasterScorecard[]
  missingInputs: string[]
}

/** 把引擎输出整理成与 ReportDocument 对齐的结构。 */
export function assembleScoredCompany(
  factBase: FactBase,
  market: MarketSnapshot,
  outcomes: readonly ScorecardOutcome[],
): ScoredCompany {
  const masters: MasterVerdict[] = outcomes.map((outcome) => ({
    masterId: outcome.masterId,
    verdict: outcome.verdict,
    oneLiner: outcome.oneLiner,
  }))

  const scorecards: MasterScorecard[] = outcomes.map((outcome) => ({
    masterId: outcome.masterId,
    dimensions: outcome.dimensions.map((dimension) => ({
      dimensionId: dimension.dimensionId,
      score: dimension.score,
      confidence: dimension.confidence,
      factRefs: [...dimension.factRefs],
    })),
    vetoes: outcome.vetoes.map((veto) => ({
      ruleId: veto.ruleId,
      triggered: veto.triggered,
      ...(veto.factRef ? { factRef: veto.factRef } : {}),
    })),
  }))

  const missingInputs = [...new Set(outcomes.flatMap((outcome) => outcome.missingInputs))].sort()

  return {
    schemaVersion: 1,
    ticker: factBase.company.hkCode,
    companyName: factBase.company.name,
    asOf: market.asOf,
    masters,
    scorecards,
    missingInputs,
  }
}

/** 确定性序列化：键按固定顺序，维度与结论保持引擎输出顺序。 */
export function serializeScoredCompany(scored: ScoredCompany): string {
  const ordered = {
    schemaVersion: scored.schemaVersion,
    ticker: scored.ticker,
    companyName: scored.companyName,
    asOf: scored.asOf,
    masters: scored.masters.map((master) => ({
      masterId: master.masterId,
      verdict: master.verdict,
      oneLiner: master.oneLiner,
    })),
    scorecards: scored.scorecards.map((card) => ({
      masterId: card.masterId,
      dimensions: card.dimensions.map((dimension) => ({
        dimensionId: dimension.dimensionId,
        score: dimension.score,
        confidence: dimension.confidence,
        factRefs: [...dimension.factRefs],
      })),
      vetoes: card.vetoes.map((veto) => ({
        ruleId: veto.ruleId,
        triggered: veto.triggered,
        ...(veto.factRef ? { factRef: veto.factRef } : {}),
      })),
    })),
    missingInputs: [...scored.missingInputs],
  }

  return `${JSON.stringify(ordered, null, 2)}\n`
}
