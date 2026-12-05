import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { CompanyRef, FactBase } from '../../src/core/facts/types'
import { ALL_FACT_IDS } from '../../src/core/facts/ids'
import { MASTER_LABELS } from '../../src/constants/labels'
import type { MarketSnapshot } from '../../src/core/market/types'
import { MARKET_METRIC_IDS } from '../../src/core/market/types'
import { serializeReport } from '../../src/core/report/compose'
import { readLlmConfig } from '../../src/core/roundtable/config'
import type { LlmConfig } from '../../src/core/roundtable/config'
import { parseDebateResponse } from '../../src/core/roundtable/parse'
import { buildDebatePrompt } from '../../src/core/roundtable/prompt'
import type { PromptFact } from '../../src/core/roundtable/prompt'
import type { DebateEntry, ReportDocument } from '../../src/types/report'

const ROOT = process.cwd()
const REPORTS_DIR = resolve(ROOT, 'data/reports')
const FACTS_DIR = resolve(ROOT, 'data/facts')
const MARKET_DIR = resolve(ROOT, 'data/market')
const UNIVERSE_PATH = resolve(ROOT, 'data/universe.json')

const KNOWN_FACTS = new Set<string>([...ALL_FACT_IDS, ...MARKET_METRIC_IDS])
const MAX_POINTS = 3

interface Failure {
  ticker: string
  reason: string
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function callModel(config: LlmConfig, system: string, user: string): Promise<string> {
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
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(60_000),
  })

  if (!response.ok) {
    const body = (await response.text()).slice(0, 200)
    throw new Error(`模型 HTTP ${response.status}：${body}`)
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  const content = payload.choices?.[0]?.message?.content
  if (!content) {
    throw new Error('模型返回为空')
  }
  return content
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

  const facts: PromptFact[] = []
  for (const id of [...ids].sort()) {
    if (id.startsWith('market.')) {
      const value = marketValue(id, market)
      facts.push({ id, value, confidence: value === null ? 0 : 0.9 })
      continue
    }
    const series = factBase.facts[id]
    const point = series?.points[series.points.length - 1]
    facts.push({ id, value: point?.value ?? null, confidence: point?.confidence ?? 0 })
  }
  return facts
}

async function main(): Promise<void> {
  const config = readLlmConfig(process.env)
  if (!config) {
    console.log('未配置 LLM（LLM_BASE_URL / LLM_MODEL / LLM_API_KEY），跳过辩论生成。报告保持不变。')
    return
  }

  const universe = readJson<CompanyRef[]>(UNIVERSE_PATH)
  const codeByTicker = new Map(universe.map((item) => [item.hkCode, item.aCode]))
  const requested = new Set(process.argv.slice(2).filter((arg) => /^\d{5}$/.test(arg)))

  const files = readdirSync(REPORTS_DIR)
    .filter((file) => file.endsWith('.json') && !file.startsWith('_'))
    .sort()
    .filter((file) => requested.size === 0 || requested.has(file.slice(0, 5)))

  const failures: Failure[] = []
  let generated = 0

  for (const file of files) {
    const ticker = file.slice(0, 5)
    const aCode = codeByTicker.get(ticker)
    const reportPath = resolve(REPORTS_DIR, file)

    try {
      if (!aCode) throw new Error('标的池里找不到对应的 A 股代码')
      const factsPath = resolve(FACTS_DIR, `${aCode}.json`)
      const marketPath = resolve(MARKET_DIR, `${ticker}.json`)
      if (!existsSync(factsPath) || !existsSync(marketPath)) {
        throw new Error('缺少事实或行情快照')
      }

      const report = readJson<ReportDocument>(reportPath)
      const factBase = readJson<FactBase>(factsPath)
      const market = readJson<MarketSnapshot>(marketPath)

      const points = report.divergence.slice(0, MAX_POINTS)
      if (points.length === 0) {
        continue
      }

      const fresh: DebateEntry[] = []
      for (const point of points) {
        const prompt = buildDebatePrompt({
          companyName: report.companyName,
          point,
          facts: collectFacts(report, point.dimensionId, factBase, market),
        })

        const raw = await callModel(config, prompt.system, prompt.user)
        const allowed = new Set(point.masterScores.map((item) => item.masterId))
        const aliases = new Map(
          Object.entries(MASTER_LABELS).map(([id, label]) => [label, id]),
        )
        const parsed = parseDebateResponse(
          raw,
          point.dimensionId,
          allowed,
          (id) => KNOWN_FACTS.has(id),
          aliases,
        )

        if (parsed.rejected.length > 0) {
          console.log(`  ${ticker} ${point.dimensionId} 丢弃：${parsed.rejected.join('；')}`)
        }
        fresh.push(...parsed.entries)
      }

      if (fresh.length === 0) {
        throw new Error('没有通过校验的发言')
      }

      const regenerated = new Set(points.map((point) => point.dimensionId))
      const kept = report.debate.filter((entry) => !regenerated.has(entry.divergenceId))
      const updated: ReportDocument = { ...report, debate: [...kept, ...fresh] }

      writeFileSync(reportPath, serializeReport(updated), 'utf8')
      generated += 1
      console.log(`[${generated}] ${ticker} ${report.companyName} 生成 ${fresh.length} 条发言`)
    } catch (error) {
      failures.push({ ticker, reason: messageOf(error) })
      console.error(`${ticker} 失败：${messageOf(error)}`)
    }
  }

  if (failures.length > 0) {
    console.error(`\n${failures.length} 只标的失败`)
    process.exitCode = 1
    return
  }

  console.log(`\n完成：${generated} 只标的生成辩论`)
}

await main()
