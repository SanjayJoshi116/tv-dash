import { describe, expect, it } from 'vitest'
import { showPath } from './paths'
import { tvId } from '../utils/series.fixture'

describe('route paths', () => {
  it('showPath builds the show URL', () => {
    expect(showPath(tvId(1396))).toBe('/shows/1396')
  })
})
