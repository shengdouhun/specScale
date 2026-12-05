/**
 * 报告渲染契约（design.md - D7）。
 *
 * 这是界面层与未来的数据/评分引擎之间唯一的约定：
 * - 每个分数都带 `factRefs`，指向 Fact Base 的字段 id；
 * - 每条论点也带 `factRefs`，让「无证据陈述」可以在类型层面被判定；
 * - `Verdict` 保留 `insufficient-data`，老师在证据不足时拒绝下结论。
 */

export type Verdict = 'pass' | 'watch' | 'reject' | 'insufficient-data'

export interface MasterVerdict {
  masterId: string
  verdict: Verdict
  oneLiner: string
}

export interface DimensionScore {
  dimensionId: string
  /** 0-100 */
  score: number
  /** 0-1，该维度所依赖字段的可信度聚合 */
  confidence: number
  factRefs: string[]
}

export interface VetoResult {
  ruleId: string
  triggered: boolean
  factRef?: string
}

export interface MasterScorecard {
  masterId: string
  dimensions: DimensionScore[]
  vetoes: VetoResult[]
}

export interface MasterScore {
  masterId: string
  score: number
}

export interface DivergencePoint {
  dimensionId: string
  /** 老师之间的最大分差 */
  spread: number
  masterScores: MasterScore[]
}

export type DebateStance = 'challenge' | 'response' | 'arbitrate'

export interface DebateEntry {
  divergenceId: string
  /** 老师 id；`referee` 表示不站队的证据裁判 */
  speakerId: string
  stance: DebateStance
  text: string
  factRefs: string[]
}

export interface Hypothesis {
  id: string
  question: string
  whyItMatters: string
}

export interface ReportConclusion {
  summary: string
  masters: MasterVerdict[]
}

export interface ReportDocument {
  schemaVersion: 1
  ticker: string
  companyName: string
  /** 数据截止日，ISO 日期 */
  asOf: string
  conclusion: ReportConclusion
  scorecards: MasterScorecard[]
  divergence: DivergencePoint[]
  debate: DebateEntry[]
  hypotheses: Hypothesis[]
}
