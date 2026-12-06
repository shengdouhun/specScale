import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import type { MarketSnapshot } from '@/core/market/types'

const MARKET_DIR = resolve(process.cwd(), 'data/market')
const files = existsSync(MARKET_DIR)
  ? readdirSync(MARKET_DIR)
      .filter((file) => file.endsWith('.json') && !file.startsWith('_'))
      .sort()
  : []

function load(file: string): MarketSnapshot {
  return JSON.parse(readFileSync(resolve(MARKET_DIR, file), 'utf8')) as MarketSnapshot
}

describe.skipIf(files.length === 0)('行情快照', () => {
  it('每只标的都有快照', () => {
    expect(files.length).toBe(24)
  })

  it('字段齐全且币种为 HKD', () => {
    for (const file of files) {
      const snapshot = load(file)
      expect(snapshot.hkCode ?? '').toMatch(/^\d{5}$/)
      expect(snapshot.aCode).toMatch(/^\d{6}$/)
      expect(snapshot.currency).toBe('HKD')
      expect(snapshot.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(snapshot.source.length).toBeGreaterThan(0)
    }
  })

  it('价格不为空，估值倍数为数字或 null', () => {
    for (const file of files) {
      const snapshot = load(file)
      expect(typeof snapshot.price, file).toBe('number')
      for (const value of [snapshot.pe, snapshot.pb]) {
        if (value !== null) {
          expect(Number.isFinite(value), file).toBe(true)
        }
      }
    }
  })
})
