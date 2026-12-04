import { describe, expect, it } from 'vitest'
import { parseTvId } from './tvId'

describe('parseTvId', () => {
  it('accepts canonical positive integers', () => {
    expect(parseTvId('1')).toBe(1)
    expect(parseTvId('1396')).toBe(1396)
  })

  it('rejects everything else', () => {
    for (const p of [
      undefined,
      '',
      '0',
      '012',
      '-1',
      '1.0',
      '1e3',
      '0x1',
      ' 12',
      '12 ',
      '%31',
      'abc',
      '99999999999999999999',
    ]) {
      expect(parseTvId(p), String(p)).toBeNull()
    }
  })
})
