import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { validateFactBase } from '@/core/facts/validate'
import { serializeFactBase } from '../../scripts/facts/snapshot'

const FACTS_DIR = resolve(process.cwd(), 'data/facts')
const files = existsSync(FACTS_DIR)
  ? readdirSync(FACTS_DIR)
      .filter((file) => file.endsWith('.json') && !file.startsWith('_'))
      .sort()
  : []

describe.skipIf(files.length === 0)('快照离线重放', () => {
  it('每份快照都能原样重放（字节一致）', () => {
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      const text = readFileSync(resolve(FACTS_DIR, file), 'utf8')
      const parsed = JSON.parse(text) as unknown
      expect(serializeFactBase(parsed as never)).toBe(text)
    }
  })

  it('每份快照都通过契约校验', () => {
    for (const file of files) {
      const text = readFileSync(resolve(FACTS_DIR, file), 'utf8')
      expect(validateFactBase(JSON.parse(text))).toEqual([])
    }
  })
})
