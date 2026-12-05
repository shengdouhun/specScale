import type { FactPoint } from './types'

/** 已审计年报直接取数 */
export const CONFIDENCE_AUDITED_ANNUAL = 0.95
/** 未审计报告（半年报、季报） */
export const CONFIDENCE_UNAUDITED = 0.8
/** 缺失或无法计算 */
export const CONFIDENCE_MISSING = 0

export function missingPoint(period: string, source: string): FactPoint {
  return { period, value: null, source, confidence: CONFIDENCE_MISSING }
}

/**
 * 派生指标的可信度等于依赖字段的最小值；任一依赖缺失则整体缺失。
 */
export function derivedConfidence(values: readonly (number | null)[]): number {
  if (values.length === 0) {
    return CONFIDENCE_MISSING
  }
  if (values.some((value) => value === null || !Number.isFinite(value))) {
    return CONFIDENCE_MISSING
  }
  return Math.min(...(values as number[]))
}
