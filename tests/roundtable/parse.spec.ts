import { describe, expect, it } from 'vitest'

import { parseDebateResponse } from '@/core/roundtable/parse'

const KNOWN = new Set(['mk.roe', 'mk.debt_ratio'])
const SPEAKERS = new Set(['graham', 'fisher'])
const isKnownFact = (id: string): boolean => KNOWN.has(id)

const VALID = JSON.stringify({
  challenge: { speakerId: 'fisher', text: '我认为回报不足', factRefs: ['mk.roe'] },
  response: { speakerId: 'graham', text: '负债率更稳健', factRefs: ['mk.debt_ratio'] },
  arbitrate: { speakerId: 'referee', text: '需要多年序列', factRefs: ['mk.roe'] },
})

describe('辩论输出解析', () => {
  it('合法输出整条保留', () => {
    const parsed = parseDebateResponse(VALID, 'management', SPEAKERS, isKnownFact)
    expect(parsed.entries).toHaveLength(3)
    expect(parsed.rejected).toEqual([])
    expect(parsed.entries.map((entry) => entry.stance)).toEqual([
      'challenge',
      'response',
      'arbitrate',
    ])
    expect(parsed.entries.every((entry) => entry.factRefs.length > 0)).toBe(true)
  })

  it('未知字段的发言被丢弃，其余保留', () => {
    const raw = JSON.stringify({
      challenge: { speakerId: 'fisher', text: 'x', factRefs: ['mk.not_exist'] },
      response: { speakerId: 'graham', text: 'y', factRefs: ['mk.debt_ratio'] },
      arbitrate: { speakerId: 'referee', text: 'z', factRefs: ['mk.roe'] },
    })
    const parsed = parseDebateResponse(raw, 'management', SPEAKERS, isKnownFact)
    expect(parsed.entries).toHaveLength(2)
    expect(parsed.rejected[0]).toContain('未知字段')
  })

  it('发言者不在议题内被丢弃', () => {
    const raw = JSON.stringify({
      challenge: { speakerId: 'buffett', text: 'x', factRefs: ['mk.roe'] },
      response: { speakerId: 'graham', text: 'y', factRefs: ['mk.roe'] },
      arbitrate: { speakerId: 'referee', text: 'z', factRefs: ['mk.roe'] },
    })
    const parsed = parseDebateResponse(raw, 'management', SPEAKERS, isKnownFact)
    expect(parsed.entries).toHaveLength(2)
    expect(parsed.rejected[0]).toContain('发言者不在议题内')
  })

  it('返回非 JSON 时全部丢弃并给出原因', () => {
    const parsed = parseDebateResponse('这不是 JSON', 'management', SPEAKERS, isKnownFact)
    expect(parsed.entries).toEqual([])
    expect(parsed.rejected).toEqual(['返回不是合法 JSON'])
  })

  it('中文名字会被归一成老师 id', () => {
    const raw = JSON.stringify({
      challenge: { speakerId: '费雪', text: 'x', factRefs: ['mk.roe'] },
      response: { speakerId: '格雷厄姆', text: 'y', factRefs: ['mk.roe'] },
      arbitrate: { speakerId: 'referee', text: 'z', factRefs: ['mk.roe'] },
    })
    const aliases = new Map([
      ['费雪', 'fisher'],
      ['格雷厄姆', 'graham'],
    ])
    const parsed = parseDebateResponse(raw, 'management', SPEAKERS, isKnownFact, aliases)
    expect(parsed.entries.map((entry) => entry.speakerId)).toEqual([
      'fisher',
      'graham',
      'referee',
    ])
  })
})
