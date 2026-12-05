import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import type { RawReport } from '../../scripts/facts/adapters/eastmoney'
import { buildFactBase } from '../../scripts/facts/normalize'
import { serializeFactBase } from '../../scripts/facts/snapshot'

const COMPANY = {
  name: '海螺水泥',
  hkCode: '00914',
  aCode: '600585',
  industry: '建材',
}

function loadFixture(name: string): RawReport {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), `tests/facts/fixtures/${name}.json`), 'utf8'),
  ) as RawReport
}

const reports = {
  balance: loadFixture('balance'),
  income: loadFixture('income'),
  cashflow: loadFixture('cashflow'),
}

describe('快照确定性', () => {
  it('同一份数据序列化两次得到完全相同的字节', () => {
    const factBase = buildFactBase(COMPANY, reports, '2026-01-01T00:00:00.000Z')
    expect(serializeFactBase(factBase)).toBe(serializeFactBase(factBase))
  })

  it('字段按字典序输出', () => {
    const factBase = buildFactBase(COMPANY, reports, '2026-01-01T00:00:00.000Z')
    const parsed = JSON.parse(serializeFactBase(factBase)) as {
      facts: Record<string, unknown>
    }
    const ids = Object.keys(parsed.facts)
    expect(ids).toEqual([...ids].sort())
  })

  it('抓取时间不影响事实本身', () => {
    const first = buildFactBase(COMPANY, reports, '2026-01-01T00:00:00.000Z')
    const second = buildFactBase(COMPANY, reports, '2026-06-01T00:00:00.000Z')
    expect(first.facts).toEqual(second.facts)
    expect(first.periods).toEqual(second.periods)
    expect(first.meta.fetchedAt).not.toBe(second.meta.fetchedAt)
  })
})
