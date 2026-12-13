import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { CompanyRef } from '../../src/core/facts/types'
import { validateFactBase } from '../../src/core/facts/validate'
import { fetchAllReports } from './adapters/eastmoney'
import { buildFactBase } from '../../src/core/facts/normalize'
import { serializeFactBase } from './snapshot'

const ROOT = process.cwd()
const UNIVERSE_PATH = resolve(ROOT, 'data/universe.json')
const OUTPUT_DIR = resolve(ROOT, 'data/facts')

interface Failure {
  aCode: string
  name: string
  reason: string
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))

async function main(): Promise<void> {
  const universe = JSON.parse(readFileSync(UNIVERSE_PATH, 'utf8')) as CompanyRef[]
  mkdirSync(OUTPUT_DIR, { recursive: true })

  const failures: Failure[] = []

  for (const [index, company] of universe.entries()) {
    const label = `[${index + 1}/${universe.length}] ${company.aCode} ${company.name}`
    try {
      const reports = await fetchAllReports(company.aCode!)
      const factBase = buildFactBase(company, reports, new Date().toISOString())

      const issues = validateFactBase(factBase)
      if (issues.length > 0) {
        const preview = issues
          .slice(0, 3)
          .map((issue) => `${issue.path} ${issue.message}`)
          .join('；')
        throw new Error(`契约校验失败：${preview}`)
      }

      writeFileSync(
        resolve(OUTPUT_DIR, `${company.aCode!}.json`),
        serializeFactBase(factBase),
        'utf8',
      )
      console.log(
        `${label} OK periods=${factBase.periods.length} missing=${factBase.missing.length}`,
      )
    } catch (error) {
      failures.push({ aCode: company.aCode!, name: company.name, reason: messageOf(error) })
      console.error(`${label} 失败：${messageOf(error)}`)
    }

    await sleep(400)
  }

  if (failures.length > 0) {
    writeFileSync(
      resolve(OUTPUT_DIR, '_failures.json'),
      `${JSON.stringify(failures, null, 2)}\n`,
      'utf8',
    )
    console.error(`\n${failures.length} 只标的失败，详情见 data/facts/_failures.json`)
    process.exitCode = 1
    return
  }

  console.log(`\n全部完成：${universe.length} 只`)
}

await main()
