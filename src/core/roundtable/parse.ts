import type { DebateEntry, DebateStance } from '@/types/report'

export interface ParsedDebate {
  entries: DebateEntry[]
  rejected: string[]
}

const STANCES: readonly DebateStance[] = ['challenge', 'response', 'arbitrate']
const MAX_TEXT = 240

function stripFences(raw: string): string {
  const trimmed = raw.trim()
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed)
  return fenced?.[1] ?? trimmed
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * 解析并校验模型输出。任何一条不合法只丢弃该条，不影响其余。
 */
export function parseDebateResponse(
  raw: string,
  divergenceId: string,
  allowedSpeakers: ReadonlySet<string>,
  isKnownFact: (id: string) => boolean,
  aliases: ReadonlyMap<string, string> = new Map(),
): ParsedDebate {
  const entries: DebateEntry[] = []
  const rejected: string[] = []

  let payload: unknown
  try {
    payload = JSON.parse(stripFences(raw))
  } catch {
    return { entries, rejected: ['返回不是合法 JSON'] }
  }

  if (!isRecord(payload)) {
    return { entries, rejected: ['返回不是对象'] }
  }

  for (const stance of STANCES) {
    const item = payload[stance]
    if (!isRecord(item)) {
      rejected.push(`${stance}: 缺失`)
      continue
    }

    const rawSpeaker = typeof item.speakerId === 'string' ? item.speakerId.trim() : ''
    const speakerId = aliases.get(rawSpeaker) ?? rawSpeaker
    const text = typeof item.text === 'string' ? item.text.trim() : ''
    const factRefs = Array.isArray(item.factRefs)
      ? item.factRefs.filter((ref): ref is string => typeof ref === 'string')
      : []

    const speakerAllowed =
      speakerId === 'referee' || allowedSpeakers.has(speakerId)

    if (!speakerAllowed) {
      rejected.push(`${stance}: 发言者不在议题内（${speakerId || '空'}）`)
      continue
    }
    if (text === '') {
      rejected.push(`${stance}: 内容为空`)
      continue
    }
    if (factRefs.length === 0) {
      rejected.push(`${stance}: 没有引用字段`)
      continue
    }
    const unknown = factRefs.filter((ref) => !isKnownFact(ref))
    if (unknown.length > 0) {
      rejected.push(`${stance}: 引用了未知字段（${unknown.join('、')}）`)
      continue
    }

    entries.push({
      divergenceId,
      speakerId,
      stance,
      text: text.slice(0, MAX_TEXT),
      factRefs: [...new Set(factRefs)],
    })
  }

  return { entries, rejected }
}
