import type { DebateStance, Verdict } from '@/types/report'

export const MASTER_LABELS: Record<string, string> = {
  graham: '格雷厄姆',
  buffett: '巴菲特',
  fisher: '费雪',
  referee: '证据裁判',
}

export const DIMENSION_LABELS: Record<string, string> = {
  'asset-discount': '资产折价',
  moat: '护城河',
  growth: '成长质量',
  management: '管理层',
  price: '价格',
}

export const VERDICT_LABELS: Record<Verdict, string> = {
  pass: '通过',
  watch: '观察',
  reject: '否决',
  'insufficient-data': '数据不足',
}

export const STANCE_LABELS: Record<DebateStance, string> = {
  challenge: '质询',
  response: '回应',
  arbitrate: '裁决',
}

export function masterLabel(id: string): string {
  return MASTER_LABELS[id] ?? id
}

export function dimensionLabel(id: string): string {
  return DIMENSION_LABELS[id] ?? id
}
