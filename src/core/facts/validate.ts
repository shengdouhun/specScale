import { CONFIDENCE_MISSING } from './confidence'
import { ALL_FACT_IDS, FACT_SPECS, isDerivedFactId } from './ids'
import type { FactId } from './ids'

export interface ValidationIssue {
  path: string
  message: string
}

const PERIOD_PATTERN = /^\d{4}A$/
const HK_CODE_PATTERN = /^\d{5}$/
const A_CODE_PATTERN = /^\d{6}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

/**
 * 校验 Fact Base 的完整性与自洽性。返回空数组表示通过。
 * 这里只做结构校验，不判断数值是否合理（那是业务规则的事）。
 */
export function validateFactBase(input: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const push = (path: string, message: string): void => {
    issues.push({ path, message })
  }

  if (!isRecord(input)) {
    return [{ path: '$', message: 'Fact Base 必须是一个对象' }]
  }

  if (input.schemaVersion !== 1) {
    push('schemaVersion', '必须为 1')
  }
  if (input.accountingStandard !== 'CAS' && input.accountingStandard !== 'IFRS') {
    push('accountingStandard', '必须是 CAS 或 IFRS')
  }
  if (input.currency !== 'CNY' && input.currency !== 'HKD') {
    push('currency', '必须是 CNY 或 HKD')
  }

  if (!isRecord(input.company)) {
    push('company', '缺失')
  } else {
    const company = input.company
    for (const key of ['name', 'industry'] as const) {
      const value = company[key]
      if (typeof value !== 'string' || value.trim() === '') {
        push(`company.${key}`, '必须是非空字符串')
      }
    }
    const hkCode = company.hkCode
    const aCode = company.aCode
    if (typeof hkCode !== 'string' || !HK_CODE_PATTERN.test(hkCode)) {
      push('company.hkCode', '必须是 5 位数字')
    }
    if (aCode !== undefined && (typeof aCode !== 'string' || !A_CODE_PATTERN.test(aCode))) {
      push('company.aCode', '存在时必须是 6 位数字')
    }
  }

  const periods = input.periods
  if (!Array.isArray(periods) || periods.length === 0) {
    push('periods', '必须是非空数组')
  } else {
    periods.forEach((period, index) => {
      if (typeof period !== 'string' || !PERIOD_PATTERN.test(period)) {
        push(`periods[${index}]`, '格式应为 YYYY A，例如 2024A')
      }
    })
    const strings = periods.filter((period): period is string => typeof period === 'string')
    const sorted = [...strings].sort()
    if (JSON.stringify(sorted) !== JSON.stringify(strings)) {
      push('periods', '必须升序且无重复')
    }
    if (new Set(strings).size !== strings.length) {
      push('periods', '不能包含重复期间')
    }
  }

  const facts = input.facts
  if (!isRecord(facts)) {
    push('facts', '必须是对象')
    return issues
  }

  const periodList = Array.isArray(periods)
    ? periods.filter((period): period is string => typeof period === 'string')
    : []

  for (const id of ALL_FACT_IDS) {
    const series = facts[id]
    if (!isRecord(series)) {
      push(`facts.${id}`, '缺失')
      continue
    }
    validateSeries(series, id, periodList, push)
  }

  for (const id of Object.keys(facts)) {
    if (!(ALL_FACT_IDS as readonly string[]).includes(id)) {
      push(`facts.${id}`, '未知字段 id')
    }
  }

  validateMissing(facts, input.missing, periodList, push)

  if (!isRecord(input.meta)) {
    push('meta', '缺失')
  } else {
    if (typeof input.meta.adapter !== 'string' || input.meta.adapter === '') {
      push('meta.adapter', '必须是非空字符串')
    }
    if (typeof input.meta.fetchedAt !== 'string' || input.meta.fetchedAt === '') {
      push('meta.fetchedAt', '必须是非空字符串')
    }
  }

  return issues
}

function validateSeries(
  series: Record<string, unknown>,
  id: FactId,
  periods: string[],
  push: (path: string, message: string) => void,
): void {
  const spec = FACT_SPECS[id]
  if (series.unit !== spec.unit) {
    push(`facts.${id}.unit`, `应为 ${spec.unit}`)
  }

  const isDerived = isDerivedFactId(id)
  if (series.derived !== isDerived) {
    push(`facts.${id}.derived`, `应为 ${String(isDerived)}`)
  }

  if (!isStringArray(series.dependsOn)) {
    push(`facts.${id}.dependsOn`, '必须是字符串数组')
  } else if (isDerived && series.dependsOn.length === 0) {
    push(`facts.${id}.dependsOn`, '派生字段必须声明依赖')
  } else if (!isDerived && series.dependsOn.length > 0) {
    push(`facts.${id}.dependsOn`, '基础字段不应声明依赖')
  }

  const points = series.points
  if (!Array.isArray(points)) {
    push(`facts.${id}.points`, '必须是数组')
    return
  }
  if (points.length !== periods.length) {
    push(`facts.${id}.points`, `长度应为 ${periods.length}`)
  }

  points.forEach((point, index) => {
    const path = `facts.${id}.points[${index}]`
    if (!isRecord(point)) {
      push(path, '必须是对象')
      return
    }
    if (point.period !== periods[index]) {
      push(`${path}.period`, `应为 ${periods[index] ?? ''}`)
    }
    const confidence = point.confidence
    if (typeof confidence !== 'number' || !Number.isFinite(confidence)) {
      push(`${path}.confidence`, '必须是数字')
    } else if (confidence < 0 || confidence > 1) {
      push(`${path}.confidence`, '必须在 0 与 1 之间')
    }
    const value = point.value
    if (value !== null && (typeof value !== 'number' || !Number.isFinite(value))) {
      push(`${path}.value`, '必须是有限数字或 null')
    }
    if (value === null && confidence !== CONFIDENCE_MISSING) {
      push(`${path}.confidence`, '值为 null 时可信度必须为 0')
    }
    if (typeof value === 'number' && confidence === CONFIDENCE_MISSING) {
      push(`${path}.confidence`, '有值时可信度不能为 0')
    }
  })
}

function validateMissing(
  facts: Record<string, unknown>,
  missing: unknown,
  periods: string[],
  push: (path: string, message: string) => void,
): void {
  if (!isStringArray(missing)) {
    push('missing', '必须是字符串数组')
    return
  }
  if (JSON.stringify([...missing].sort()) !== JSON.stringify(missing)) {
    push('missing', '必须升序')
  }

  const expected = ALL_FACT_IDS.filter((id) => {
    const series = facts[id]
    if (!isRecord(series) || !Array.isArray(series.points)) {
      return false
    }
    const points = series.points
    return (
      points.length === periods.length &&
      points.every((point) => isRecord(point) && point.value === null)
    )
  })

  const expectedSet = new Set<string>(expected)
  const actualSet = new Set(missing)
  for (const id of actualSet) {
    if (!(ALL_FACT_IDS as readonly string[]).includes(id)) {
      push(`missing.${id}`, '未知字段 id')
    }
  }
  for (const id of expectedSet) {
    if (!actualSet.has(id)) {
      push(`missing.${id}`, '所有期间为 null 的字段必须进入缺失清单')
    }
  }
  for (const id of actualSet) {
    if (!expectedSet.has(id)) {
      push(`missing.${id}`, '该字段并非所有期间都缺失')
    }
  }
}
