import { describe, expect, it } from 'vitest'
import { hasNewEpisodes } from './progress'
import { isoDate, makeSeries } from './series.fixture'

describe('hasNewEpisodes', () => {
  const show = (lastWatched: string | null, lastEpisodeAirDate: string | null) =>
    makeSeries({
      lastWatched: lastWatched == null ? null : isoDate(lastWatched),
      lastEpisodeAirDate: lastEpisodeAirDate == null ? null : isoDate(lastEpisodeAirDate),
    })

  it('the last episode aired after the last watch → new', () => {
    expect(hasNewEpisodes(show('2026-03-01', '2026-05-10'))).toBe(true)
  })

  it('aired the same day as the last watch → not new', () => {
    expect(hasNewEpisodes(show('2026-05-10', '2026-05-10'))).toBe(false)
  })

  it('watched after the last episode → not new', () => {
    expect(hasNewEpisodes(show('2026-05-12', '2026-05-10'))).toBe(false)
  })

  it('either date unknown → not new', () => {
    expect(hasNewEpisodes(show(null, '2026-05-10'))).toBe(false)
    expect(hasNewEpisodes(show('2026-03-01', null))).toBe(false)
    expect(hasNewEpisodes(show(null, null))).toBe(false)
  })
})
