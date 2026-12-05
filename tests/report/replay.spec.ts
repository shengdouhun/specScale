import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { serializeReport } from '@/core/report/compose'
import type { ReportDocument } from '@/types/report'

const REPORTS_DIR = resolve(process.cwd(), 'data/reports')
const files = existsSync(REPORTS_DIR)
  ? readdirSync(REPORTS_DIR)
      .filter((file) => file.endsWith('.json') && !file.startsWith('_'))
      .sort()
  : []

describe.skipIf(files.length === 0)('报告快照', () => {
  it('24 只标的都有报告', () => {
    expect(files.length).toBe(24)
  })

  it('每份报告都能原样重放（字节一致）', () => {
    for (const file of files) {
      const text = readFileSync(resolve(REPORTS_DIR, file), 'utf8')
      const parsed = JSON.parse(text) as ReportDocument
      expect(serializeReport(parsed)).toBe(text)
    }
  })

  it('每份报告结构完整', () => {
    for (const file of files) {
      const report = JSON.parse(
        readFileSync(resolve(REPORTS_DIR, file), 'utf8'),
      ) as ReportDocument

      expect(report.schemaVersion).toBe(1)
      expect(report.ticker).toMatch(/^\d{5}$/)
      expect(report.companyName.length).toBeGreaterThan(0)
      expect(report.conclusion.masters).toHaveLength(3)
      expect(report.scorecards).toHaveLength(3)
      expect(report.hypotheses.length).toBeGreaterThan(0)
      // 辩论可能为空（未跑 debate:build），但一旦存在就必须有证据引用
      expect(Array.isArray(report.debate)).toBe(true)
      for (const entry of report.debate) {
        expect(entry.factRefs.length).toBeGreaterThan(0)
        expect(['challenge', 'response', 'arbitrate']).toContain(entry.stance)
        expect(entry.text.length).toBeGreaterThan(0)
      }
    }
  })
})
