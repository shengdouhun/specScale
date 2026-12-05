import type { Aggregate } from './types'

export interface NumericPoint {
  period: string
  value: number | null
  confidence: number
}

export interface Aggregated {
  value: number | null
  confidence: number
}

function yearOf(period: string): number | null {
  const year = Number(period.slice(0, 4))
  return Number.isFinite(year) ? year : null
}

function validPoints(points: readonly NumericPoint[]): { point: NumericPoint; value: number }[] {
  const result: { point: NumericPoint; value: number }[] = []
  for (const point of points) {
    if (point.value !== null && Number.isFinite(point.value)) {
      result.push({ point, value: point.value })
    }
  }
  return result
}

function minConfidence(points: readonly NumericPoint[]): number {
  if (points.length === 0) {
    return 0
  }
  return Math.min(...points.map((point) => point.confidence))
}

/**
 * 聚合序列。返回值缺失时为 null；可信度取所使用点的最小值。
 */
export function aggregate(points: readonly NumericPoint[], mode: Aggregate): Aggregated {
  const valid = validPoints(points)
  if (valid.length === 0) {
    return { value: null, confidence: 0 }
  }

  const confidence = minConfidence(valid.map((item) => item.point))

  switch (mode) {
    case 'latest': {
      const last = valid[valid.length - 1]
      return last ? { value: last.value, confidence: last.point.confidence } : { value: null, confidence: 0 }
    }
    case 'average': {
      const sum = valid.reduce((total, item) => total + item.value, 0)
      return { value: sum / valid.length, confidence }
    }
    case 'stdev': {
      if (valid.length < 2) {
        return { value: null, confidence: 0 }
      }
      const mean = valid.reduce((total, item) => total + item.value, 0) / valid.length
      const variance =
        valid.reduce((total, item) => total + (item.value - mean) ** 2, 0) / (valid.length - 1)
      return { value: Math.sqrt(variance), confidence }
    }
    case 'cagr': {
      const first = valid[0]
      const last = valid[valid.length - 1]
      if (!first || !last) {
        return { value: null, confidence: 0 }
      }
      const startYear = yearOf(first.point.period)
      const endYear = yearOf(last.point.period)
      if (startYear === null || endYear === null || endYear <= startYear) {
        return { value: null, confidence: 0 }
      }
      if (first.value <= 0 || last.value <= 0) {
        return { value: null, confidence: 0 }
      }
      const years = endYear - startYear
      return { value: (last.value / first.value) ** (1 / years) - 1, confidence }
    }
    default: {
      return { value: null, confidence: 0 }
    }
  }
}
