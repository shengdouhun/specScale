import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { FactBase } from '../../src/core/facts/types'
import { validateFactBase } from '../../src/core/facts/validate'

const FACTS_DIR = resolve(process.cwd(), 'data/facts')

interface Row {
  file: string
  periods: number
  facts: number
  missing: number
  issues: number
}

function main(): void {
  if (!existsSync(FACTS_DIR)) {
    console.error('data/facts 不存在，请先运行 pnpm facts:fetch')
    process.exitCode = 1
    return
  }

  const files = readdirSync(FACTS_DIR)
    .filter((file) => file.endsWith('.json') && !file.startsWith('_'))
    .sort()

  if (files.length === 0) {
    console.error('data/facts 里没有快照，请先运行 pnpm facts:fetch')
    process.exitCode = 1
    return
  }

  const rows: Row[] = []
  let failed = 0

  for (const file of files) {
    const path = resolve(FACTS_DIR, file)
    let factBase: FactBase
    try {
      factBase = JSON.parse(readFileSync(path, 'utf8')) as FactBase
    } catch (error) {
      failed += 1
      console.error(`${file}: 无法解析（${error instanceof Error ? error.message : String(error)}）`)
      continue
    }

    const issues = validateFactBase(factBase)
    rows.push({
      file,
      periods: Array.isArray(factBase.periods) ? factBase.periods.length : 0,
      facts: Object.keys(factBase.facts ?? {}).length,
      missing: Array.isArray(factBase.missing) ? factBase.missing.length : 0,
      issues: issues.length,
    })

    if (issues.length > 0) {
      failed += 1
      for (const issue of issues.slice(0, 5)) {
        console.error(`${file} ${issue.path}: ${issue.message}`)
      }
    }
  }

  console.table(rows)

  if (failed > 0) {
    console.error(`\n${failed} 份快照未通过校验`)
    process.exitCode = 1
    return
  }

  const totalMissing = rows.reduce((sum, row) => sum + row.missing, 0)
  console.log(`\n${rows.length} 份快照全部通过，缺失字段合计 ${totalMissing} 个`)
}

main()
