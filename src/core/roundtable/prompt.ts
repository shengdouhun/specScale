import { dimensionLabel, masterLabel } from '@/constants/labels'
import { factLabel } from '@/core/facts/ids'
import type { DivergencePoint } from '@/types/report'

export interface PromptFact {
  id: string
  value: number | null
  confidence: number
}

export interface DebatePromptInput {
  companyName: string
  point: DivergencePoint
  facts: PromptFact[]
}

const SYSTEM_PROMPT = [
  '你是一个圆桌辩论的记录员，不是投资顾问。',
  '你只能使用用户提供的字段，不得引入任何外部数字或常识性估算。',
  '每条发言必须引用至少一个字段 id，字段 id 必须来自用户给出的列表。',
  '证据裁判不站队，只追问三件事：依赖哪条证据、证据错了结论会不会翻转、还需要什么数据才能裁决。',
  '只输出 JSON，不要任何解释、不要 Markdown 代码块。',
].join('\n')

function formatFact(fact: PromptFact): string {
  const value = fact.value === null ? '缺失' : String(fact.value)
  return `- ${fact.id}（${factLabel(fact.id)}）= ${value}，可信度 ${fact.confidence}`
}

export function buildDebatePrompt(input: DebatePromptInput): { system: string; user: string } {
  const { companyName, point, facts } = input

  const scores = point.masterScores
    .map((item) => `${masterLabel(item.masterId)} ${item.score} 分`)
    .join('、')

  const user = [
    `公司：${companyName}`,
    `议题：${dimensionLabel(point.dimensionId)}（分差 ${point.spread}）`,
    `老师分数：${scores}`,
    `可用发言者 id：${point.masterScores.map((item) => item.masterId).join('、')}、referee（裁判）`,
    '',
    '可用字段：',
    ...(facts.length > 0 ? facts.map(formatFact) : ['- 无可用字段']),
    '',
    '请输出如下 JSON：',
    '{"challenge":{"speakerId":"<老师 id>","text":"...","factRefs":["<字段 id>"]},',
    ' "response":{"speakerId":"<老师 id>","text":"...","factRefs":["<字段 id>"]},',
    ' "arbitrate":{"speakerId":"referee","text":"...","factRefs":["<字段 id>"]}}',
    '每条 text 不超过 120 字。',
  ].join('\n')

  return { system: SYSTEM_PROMPT, user }
}
