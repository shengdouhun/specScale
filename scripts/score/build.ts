import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { CompanyRef, FactBase } from '../../src/core/facts/types'
import type { MarketSnapshot } from '../../src/core/market/types'
import {
  assembleScoredCompany,
  serializeScoredCompany,
} from '../../src/core/scorecard/assemble'
import { evaluateTeacher } from '../../src/core/scorecard/evaluate'
import { TEACHERS } from '../../src/core/scorecard/teachers'

const ROOT = process.cwd()
const UNIVERSE_PATH = resolve(ROOT, 'data/universe.json')
const FACTS_DIR = resolve(ROOT, 'data/facts')
const MARKET_DIR = resolve(ROOT, 'data/market')
const OUTPUT_DIR = resolve(ROOT, 'data/scores')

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

function main(): void {
  const universe = readJson<CompanyRef[]>(UNIVERSE_PATH)
  mkdirSync(OUTPUT_DIR, { recursive: true })

  const failures: Failure[] = []

  for (const [index, company] of universe.entries()) {
    const label = `[${index + 1}/${universe.length}] ${company.aCode} ${company.name}`
    try {
      const factsPath = resolve(FACTS_DIR, `${company.aCode!}.json`)
      const marketPath = resolve(MARKET_DIR, `${company.hkCode}.json`)
      if (!existsSync(factsPath)) {
        throw new Error('缺少 Fact Base 快照，请先运行 pnpm facts:fetch')
      }
      if (!existsSync(marketPath)) {
        throw new Error('缺少行情快照，请先运行 pnpm market:fetch')
      }

      const factBase = readJson<FactBase>(factsPath)
      const market = readJson<MarketSnapshot>(marketPath)

      const outcomes = TEACHERS.map((teacher) => evaluateTeacher(teacher, factBase, market))
      const scored = assembleScoredCompany(factBase, market, outcomes)

      writeFileSync(
        resolve(OUTPUT_DIR, `${company.aCode!}.json`),
        serializeScoredCompany(scored),
        'utf8',
      )

      const summary = scored.masters
        .map((master) => `${master.masterId}=${master.verdict}`)
        .join(' ')
      console.log(`${label} OK ${summary}`)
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
    console.error(`\n${failures.length} 只标的失败，详情见 data/scores/_failures.json`)
    process.exitCode = 1
    return
  }

  console.log(`\n全部完成：${universe.length} 只`)
}

main()
