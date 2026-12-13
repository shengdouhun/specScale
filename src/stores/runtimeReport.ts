import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { buildHkFactBase } from '@/core/facts/hk'
import { buildFactBase } from '@/core/facts/normalize'
import type { CompanyRef, FactBase } from '@/core/facts/types'
import type { MarketSnapshot } from '@/core/market/types'
import { composeReport } from '@/core/report/compose'
import { assembleScoredCompany } from '@/core/scorecard/assemble'
import { evaluateTeacher } from '@/core/scorecard/evaluate'
import { TEACHERS } from '@/core/scorecard/teachers'
import type { ReportDocument } from '@/types/report'
import { fetchAMarket, fetchCompany, fetchHkStatements, fetchMarket, fetchStatements } from '@/data/remote'

const STORAGE_KEY = 'specscale.runtime.reports'
const EVIDENCE_KEY = 'specscale.runtime.evidence'

export interface RuntimeEvidence {
  facts: FactBase
  market: MarketSnapshot
}

function readCache(): Record<string, ReportDocument> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Record<string, ReportDocument>) : {}
  } catch {
    return {}
  }
}

function readEvidence(): Record<string, RuntimeEvidence> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(EVIDENCE_KEY)
    return raw ? (JSON.parse(raw) as Record<string, RuntimeEvidence>) : {}
  } catch {
    return {}
  }
}

export const useRuntimeReportStore = defineStore('runtimeReport', () => {
  const reports = ref<Record<string, ReportDocument>>(readCache())
  const evidence = ref<Record<string, RuntimeEvidence>>(readEvidence())
  const busy = ref(false)
  const error = ref('')

  const count = computed(() => Object.keys(reports.value).length)

  function persist(): void {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reports.value))
      window.localStorage.setItem(EVIDENCE_KEY, JSON.stringify(evidence.value))
    } catch {
      // 容量不足时只保留内存态，不影响本次查看
    }
  }

  function get(ticker: string): ReportDocument | undefined {
    return reports.value[ticker.toUpperCase()]
  }

  /** 现场报告的举证材料：辩论生成需要它，打包报告则从 data/ 懒加载。 */
  function getEvidence(ticker: string): RuntimeEvidence | undefined {
    return evidence.value[ticker.toUpperCase()]
  }

  async function generate(input: {
    ticker: string
    aCode?: string
    hkCode?: string
    name: string
    industry?: string
  }): Promise<ReportDocument> {
    busy.value = true
    error.value = ''
    try {
      const marketPromise = input.hkCode ? fetchMarket(input.hkCode) : fetchAMarket(input.aCode ?? '')
      const companyPromise = input.aCode
        ? fetchCompany(input.aCode).catch(() => ({ name: null, industry: null }))
        : Promise.resolve({ name: null, industry: null })
      const statementsPromise = input.aCode
        ? fetchStatements(input.aCode)
        : fetchHkStatements(input.hkCode ?? '')
      const [statements, market, companyInfo] = await Promise.all([
        statementsPromise,
        marketPromise,
        companyPromise,
      ])

      const industry = input.industry ?? companyInfo.industry ?? '未知'
      const company: CompanyRef = {
        name: input.name,
        hkCode: input.hkCode ?? input.ticker,
        ...(input.aCode ? { aCode: input.aCode } : {}),
        industry,
      }

      const factBase = input.aCode
        ? buildFactBase(company, statements, new Date().toISOString())
        : buildHkFactBase(
            { name: input.name, hkCode: input.hkCode ?? input.ticker, industry },
            statements,
            new Date().toISOString(),
          )
      const outcomes = TEACHERS.map((teacher) => evaluateTeacher(teacher, factBase, market))
      const scored = assembleScoredCompany(factBase, market, outcomes)
      const report = composeReport(factBase, scored, market)

      reports.value = { ...reports.value, [report.ticker]: report }
      evidence.value = { ...evidence.value, [report.ticker]: { facts: factBase, market } }
      persist()
      return report
    } catch (caught) {
      error.value = caught instanceof Error ? caught.message : String(caught)
      throw caught
    } finally {
      busy.value = false
    }
  }

  function clear(ticker: string): void {
    const key = ticker.toUpperCase()
    const next = { ...reports.value }
    delete next[key]
    reports.value = next
    const nextEvidence = { ...evidence.value }
    delete nextEvidence[key]
    evidence.value = nextEvidence
    persist()
  }

  return { reports, evidence, busy, error, count, get, getEvidence, generate, clear }
})
