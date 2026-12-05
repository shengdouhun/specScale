import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { serializeScoredCompany } from '@/core/scorecard/assemble'
import type { ScoredCompany } from '@/core/scorecard/assemble'

const SCORES_DIR = resolve(process.cwd(), 'data/scores')
const files = existsSync(SCORES_DIR)
  ? readdirSync(SCORES_DIR)
      .filter((file) => file.endsWith('.json') && !file.startsWith('_'))
      .sort()
  : []

function load(file: string): ScoredCompany {
  return JSON.parse(readFileSync(resolve(SCORES_DIR, file), 'utf8')) as ScoredCompany
}

describe.skipIf(files.length === 0)('评分结果', () => {
  it('每份结果都能原样重放（字节一致）', () => {
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      const text = readFileSync(resolve(SCORES_DIR, file), 'utf8')
      expect(serializeScoredCompany(JSON.parse(text) as ScoredCompany)).toBe(text)
    }
  })

  it('三位老师都有结论与评分卡', () => {
    for (const file of files) {
      const scored = load(file)
      expect(scored.masters.map((item) => item.masterId).sort()).toEqual([
        'buffett',
        'fisher',
        'graham',
      ])
      expect(scored.scorecards).toHaveLength(3)
      for (const master of scored.masters) {
        expect(['pass', 'watch', 'reject', 'insufficient-data']).toContain(master.verdict)
        expect(master.oneLiner.length).toBeGreaterThan(0)
      }
    }
  })

  it('评分卡的结构与报告契约一致', () => {
    for (const file of files) {
      for (const card of load(file).scorecards) {
        for (const dimension of card.dimensions) {
          expect(dimension.score).toBeGreaterThanOrEqual(0)
          expect(dimension.score).toBeLessThanOrEqual(100)
          expect(dimension.confidence).toBeGreaterThanOrEqual(0)
          expect(dimension.confidence).toBeLessThanOrEqual(1)
          expect(dimension.factRefs.length).toBeGreaterThan(0)
        }
      }
    }
  })
})
