import { MASTER_LABELS } from '@/constants/labels'
import { ALL_FACT_IDS } from '@/core/facts/ids'
import type { FactBase } from '@/core/facts/types'
import type { MarketSnapshot } from '@/core/market/types'
import { MARKET_METRIC_IDS } from '@/core/market/types'
import type { LlmConfig } from '@/core/roundtable/config'
import { parseDebateResponse } from '@/core/roundtable/parse'
import { buildDebatePrompt } from '@/core/roundtable/prompt'
import type { PromptFact } from '@/core/roundtable/prompt'
import type { DebateEntry, ReportDocument } from '@/types/report'

const KNOWN_FACTS = new Set<string>([...ALL_FACT_IDS, ...MARKET_METRIC_IDS])

export class LlmError extends Error {
  readonly status: number | null
  constructor(message: string, status: number | null = null) {
    super(message)
    this.name = 'LlmError'
    this.status = status
  }
}

function marketValue(metricId: string, market: MarketSnapshot): number | null {
  if (metricId === 'market.pb') return market.pb
  if (metricId === 'market.pe') return market.pe
  if (metricId === 'market.price') return market.price
  return null
}

function collectFacts(
  report: ReportDocument,
  dimensionId: string,
  factBase: FactBase,
  market: MarketSnapshot,
): PromptFact[] {
  const ids = new Set<string>()
  for (const card of report.scorecards) {
    for (const dimension of card.dimensions) {
      if (dimension.dimensionId !== dimensionId) continue
      for (const ref of dimension.factRefs) ids.add(ref)
    }
  }

  return [...ids].sort().map((id) => {
    if (id.startsWith('market.')) {
      const value = marketValue(id, market)
      return { id, value, confidence: value === null ? 0 : 0.9 }
    }
    const series = factBase.facts[id]
    const point = series?.points[series.points.length - 1]
    return { id, value: point?.value ?? null, confidence: point?.confidence ?? 0 }
  })
}

export async function callChat(
  config: LlmConfig,
  system: string,
  user: string,
  options: { json?: boolean } = {},
): Promise<string> {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature: 0.2,
      max_tokens: 700,
      // DeepSeek 要求 json_object 模式下提示里必须出现 json；连通性测试走普通文本
      ...(options.json === false ? {} : { response_format: { type: 'json_object' } }),
    }),
    signal: AbortSignal.timeout(60_000),
  })

  if (!response.ok) {
    const body = (await response.text()).slice(0, 160)
    throw new LlmError(`接口返回 ${response.status}：${body}`, response.status)
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  const content = payload.choices?.[0]?.message?.content
  if (!content) {
    throw new LlmError('模型返回为空')
  }
  return content
}

export interface GenerateResult {
  entries: DebateEntry[]
  rejected: string[]
}

/**
 * 为一份报告的每个分歧点生成辩论。纯流程：调用方注入 config 与数据。
 */
export async function generateDebate(
  config: LlmConfig,
  report: ReportDocument,
  factBase: FactBase,
  market: MarketSnapshot,
): Promise<GenerateResult> {
  const entries: DebateEntry[] = []
  const rejected: string[] = []
  const aliases = new Map(Object.entries(MASTER_LABELS).map(([id, label]) => [label, id]))

  for (const point of report.divergence.slice(0, 3)) {
    const prompt = buildDebatePrompt({
      companyName: report.companyName,
      point,
      facts: collectFacts(report, point.dimensionId, factBase, market),
    })
    const raw = await callChat(config, prompt.system, prompt.user)
    const allowed = new Set(point.masterScores.map((item) => item.masterId))
    const parsed = parseDebateResponse(
      raw,
      point.dimensionId,
      allowed,
      (id) => KNOWN_FACTS.has(id),
      aliases,
    )
    entries.push(...parsed.entries)
    rejected.push(...parsed.rejected.map((item) => `${point.dimensionId} ${item}`))
  }

  return { entries, rejected }
}
