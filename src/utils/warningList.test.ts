import { describe, expect, it } from 'vitest'
import { capNotices } from './warningList'
import type { CsvWarning } from './parseSeriesCsv'

const w = (record: number, reason: CsvWarning['reason']): CsvWarning => ({
  record,
  name: null,
  tvId: record,
  reason,
  message: `record ${record} ${reason}`,
})

describe('capNotices', () => {
  it('under / at the cap → everything, nothing more', () => {
    const list = [w(1, 'bad-date'), w(2, 'bad-date')]
    expect(capNotices(list, 2)).toEqual({ shown: list, more: [] })
    expect(capNotices(list, 5)).toEqual({ shown: list, more: [] })
  })

  it('over the cap → the first `max` per reason, in order, plus counts per reason', () => {
    const list = [
      w(1, 'bad-date'),
      w(2, 'negative-value'),
      w(3, 'bad-date'),
      w(4, 'bad-date'),
      w(5, 'negative-value'),
      w(6, 'negative-value'),
    ]
    const { shown, more } = capNotices(list, 1)
    expect(shown.map((x) => x.record)).toEqual([1, 2])
    expect(more).toEqual([
      { reason: 'bad-date', count: 2 },
      { reason: 'negative-value', count: 2 },
    ])
  })

  it('skipped-row warnings are never capped', () => {
    const list = [
      w(1, 'field-count'),
      w(2, 'field-count'),
      w(3, 'duplicate-id'),
      w(4, 'bad-date'),
      w(5, 'bad-date'),
    ]
    const { shown, more } = capNotices(list, 1)
    expect(shown.map((x) => x.record)).toEqual([1, 2, 3, 4])
    expect(more).toEqual([{ reason: 'bad-date', count: 1 }])
  })

  it('default cap is 50', () => {
    const list = Array.from({ length: 51 }, (_, i) => w(i + 1, 'bad-date'))
    expect(capNotices(list).shown).toHaveLength(50)
    expect(capNotices(list).more).toEqual([{ reason: 'bad-date', count: 1 }])
  })
})
