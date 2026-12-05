import type { FactBase } from '../facts/types'
import type { MarketSnapshot } from '../market/types'
import type { ScoredCompany } from '../scorecard/assemble'
import type { ReportDocument } from '../../types/report'
import { detectDivergence } from './divergence'
import { buildHypotheses } from './hypotheses'
import { buildSummary } from './summary'

/**
 * 把三份快照组合成一份报告。纯函数，不读文件、不访问网络。
 */
export function composeReport(
  factBase: FactBase,
  scored: ScoredCompany,
  market: MarketSnapshot,
): ReportDocument {
  const divergence = detectDivergence(scored.scorecards)

  return {
    schemaVersion: 1,
    ticker: factBase.company.hkCode,
    companyName: factBase.company.name,
    asOf: market.asOf,
    conclusion: {
      summary: buildSummary(factBase.company.name, scored.masters, divergence, scored.scorecards),
      masters: scored.masters.map((master) => ({ ...master })),
    },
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
    divergence,
    // 辩论由 roundtable 变更填充，本变更不造假内容
    debate: [],
    hypotheses: buildHypotheses(scored.scorecards, scored.missingInputs),
  }
}

/** 确定性序列化：对象键顺序固定，数组顺序由生成逻辑保证。 */
export function serializeReport(report: ReportDocument): string {
  return `${JSON.stringify(report, null, 2)}\n`
}
