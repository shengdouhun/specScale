import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { CompanyRef, FactBase } from '../../src/core/facts/types'
import type { ReportDocument } from '../../src/types/report'
import type { MarketSnapshot } from '../../src/core/market/types'
import { composeReport, serializeReport } from '../../src/core/report/compose'
import type { ScoredCompany } from '../../src/core/scorecard/assemble'

const ROOT = process.cwd()
const UNIVERSE_PATH = resolve(ROOT, 'data/universe.json')
const FACTS_DIR = resolve(ROOT, 'data/facts')
const SCORES_DIR = resolve(ROOT, 'data/scores')
const MARKET_DIR = resolve(ROOT, 'data/market')
const OUTPUT_DIR = resolve(ROOT, 'data/reports')

interface Failure {
  aCode: string
  name: string
  reason: string
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

function requireFile(path: string, hint: string): void {
  if (!existsSync(path)) {
    throw new Error(`缺少${hint}，${hint === '行情快照' ? '请先运行 pnpm market:fetch' : '请检查构建顺序'}`)
  }
}

function main(): void {
  const universe = readJson<CompanyRef[]>(UNIVERSE_PATH)
  mkdirSync(OUTPUT_DIR, { recursive: true })

  const failures: Failure[] = []

  for (const [index, company] of universe.entries()) {
    const label = `[${index + 1}/${universe.length}] ${company.aCode} ${company.name}`
    try {
      const factsPath = resolve(FACTS_DIR, `${company.aCode!}.json`)
      const scoresPath = resolve(SCORES_DIR, `${company.aCode!}.json`)
      const marketPath = resolve(MARKET_DIR, `${company.hkCode}.json`)

      requireFile(factsPath, '事实快照')
      requireFile(scoresPath, '评分结果')
      requireFile(marketPath, '行情快照')

      const factBase = readJson<FactBase>(factsPath)
      const scored = readJson<ScoredCompany>(scoresPath)
      const market = readJson<MarketSnapshot>(marketPath)

      const composed = composeReport(factBase, scored, market)

      // 重建报告时保留已有的辩论内容，避免覆盖掉 debate:build 的产物
      const outputPath = resolve(OUTPUT_DIR, `${company.hkCode}.json`)
      let preserved: ReportDocument['debate'] = []
      if (existsSync(outputPath)) {
        try {
          const previous = JSON.parse(readFileSync(outputPath, 'utf8')) as ReportDocument
          preserved = Array.isArray(previous.debate) ? previous.debate : []
        } catch {
          preserved = []
        }
      }
      const report: ReportDocument = { ...composed, debate: preserved }
      writeFileSync(outputPath, serializeReport(report), 'utf8')

      const summary = report.conclusion.masters
        .map((master) => `${master.masterId}=${master.verdict}`)
        .join(' ')
      console.log(`${label} OK 分歧 ${report.divergence.length} 假设 ${report.hypotheses.length} ${summary}`)
    } catch (error) {
      failures.push({ aCode: company.aCode!, name: company.name, reason: messageOf(error) })
      console.error(`${label} 失败：${messageOf(error)}`)
    }
  }

  if (failures.length > 0) {
    writeFileSync(
      resolve(OUTPUT_DIR, '_failures.json'),
      `${JSON.stringify(failures, null, 2)}\n`,
      'utf8',
    )
    console.error(`\n${failures.length} 只标的失败，详情见 data/reports/_failures.json`)
    process.exitCode = 1
    return
  }

  console.log(`\n全部完成：${universe.length} 只`)
}

main()
