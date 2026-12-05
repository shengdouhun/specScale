import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { CompanyRef } from '../../src/core/facts/types'
import type { MarketSnapshot } from '../../src/core/market/types'

/**
 * H 股行情抓取。
 *
 * 主源是腾讯行情：返回 GBK 编码、`~` 分隔的文本，字段位置经 6 只标的交叉核对。
 * 东方财富的 push2 接口对本机持续返回空响应（限流），因此不作为主源。
 */
const QUOTE_API = 'https://qt.gtimg.cn/q='
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'

const ROOT = process.cwd()
const UNIVERSE_PATH = resolve(ROOT, 'data/universe.json')
const OUTPUT_DIR = resolve(ROOT, 'data/market')

/** 腾讯行情字段下标（0 起） */
const INDEX = {
  code: 2,
  price: 3,
  pe: 39,
  marketCapYi: 45,
  pb: 58,
} as const

interface Failure {
  hkCode: string
  name: string
  reason: string
}

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function toNumber(raw: string | undefined): number | null {
  if (raw === undefined) {
    return null
  }
  const trimmed = raw.trim()
  if (trimmed === '' || trimmed === '-' || trimmed === '0.00') {
    return null
  }
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : null
}

async function fetchQuoteText(hkCode: string): Promise<string> {
  const response = await fetch(`${QUOTE_API}hk${hkCode}`, {
    headers: { 'user-agent': USER_AGENT },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) {
    throw new Error(`行情 HTTP ${response.status}`)
  }
  const buffer = await response.arrayBuffer()
  return new TextDecoder('gbk').decode(buffer)
}

function parseQuote(hkCode: string, text: string): MarketSnapshot {
  const marker = text.indexOf('="')
  if (marker < 0) {
    throw new Error('行情返回格式异常')
  }
  const body = text.slice(marker + 2).replace(/";?\s*$/, '')
  const parts = body.split('~')
  if (parts.length < 60) {
    throw new Error(`行情字段不足（${parts.length}）`)
  }
  if (parts[INDEX.code] !== hkCode) {
    throw new Error(`代码不匹配：期望 ${hkCode}，实际 ${String(parts[INDEX.code])}`)
  }

  const price = toNumber(parts[INDEX.price])
  const marketCapYi = toNumber(parts[INDEX.marketCapYi])
  const pb = toNumber(parts[INDEX.pb])
  const pe = toNumber(parts[INDEX.pe])

  if (price === null) {
    throw new Error('价格为空')
  }

  return {
    hkCode,
    aCode: '',
    price,
    marketCap: marketCapYi === null ? null : Number((marketCapYi * 1e8).toFixed(2)),
    pe,
    pb,
    currency: 'HKD',
    asOf: new Date().toISOString().slice(0, 10),
    source: `tencent:hk${hkCode}`,
  }
}

async function main(): Promise<void> {
  const universe = JSON.parse(readFileSync(UNIVERSE_PATH, 'utf8')) as CompanyRef[]
  mkdirSync(OUTPUT_DIR, { recursive: true })

  const failures: Failure[] = []

  for (const [index, company] of universe.entries()) {
    const label = `[${index + 1}/${universe.length}] ${company.hkCode} ${company.name}`
    try {
      const text = await fetchQuoteText(company.hkCode)
      const snapshot = { ...parseQuote(company.hkCode, text), aCode: company.aCode }
      writeFileSync(
        resolve(OUTPUT_DIR, `${company.hkCode}.json`),
        `${JSON.stringify(snapshot, null, 2)}\n`,
        'utf8',
      )
      console.log(`${label} OK price=${snapshot.price} pb=${snapshot.pb} pe=${snapshot.pe}`)
    } catch (error) {
      failures.push({ hkCode: company.hkCode, name: company.name, reason: messageOf(error) })
      console.error(`${label} 失败：${messageOf(error)}`)
    }
    await sleep(300)
  }

  if (failures.length > 0) {
    writeFileSync(
      resolve(OUTPUT_DIR, '_failures.json'),
      `${JSON.stringify(failures, null, 2)}\n`,
      'utf8',
    )
    console.error(`\n${failures.length} 只标的失败，详情见 data/market/_failures.json`)
    process.exitCode = 1
    return
  }

  console.log(`\n全部完成：${universe.length} 只`)
}

await main()
