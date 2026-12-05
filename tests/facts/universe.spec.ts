import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

interface UniverseEntry {
  name: string
  hkCode: string
  aCode: string
  industry: string
}

const universe = JSON.parse(
  readFileSync(resolve(process.cwd(), 'data/universe.json'), 'utf8'),
) as UniverseEntry[]

describe('A+H 标的池', () => {
  it('至少 20 只标的', () => {
    expect(universe.length).toBeGreaterThanOrEqual(20)
  })

  it('每条记录字段齐全', () => {
    for (const entry of universe) {
      expect(entry.name.trim().length).toBeGreaterThan(0)
      expect(entry.industry.trim().length).toBeGreaterThan(0)
      expect(entry.hkCode).toMatch(/^\d{5}$/)
      expect(entry.aCode).toMatch(/^\d{6}$/)
    }
  })

  it('港股代码与 A 股代码都不重复', () => {
    expect(new Set(universe.map((entry) => entry.hkCode)).size).toBe(universe.length)
    expect(new Set(universe.map((entry) => entry.aCode)).size).toBe(universe.length)
  })
})
