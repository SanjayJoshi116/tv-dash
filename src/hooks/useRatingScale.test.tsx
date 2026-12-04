// @vitest-environment jsdom
import { it, expect, beforeEach, afterEach } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { setRatingTiers, useRatingScale } from './useRatingScale'
import { FIXED_RATING_SCALE, type RatingScale } from '../constants/colors'
import { TvDataTestProvider, makeTvDataValue } from '../context/tvData.fixture'
import { makeSeries } from '../utils/series.fixture'
import { SETTINGS_KEY } from '../utils/settings'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

// 20 rated shows, 0.1 … 2.0: relative cutoffs = p75 1.5 / p10 0.2
const rows = Array.from({ length: 20 }, (_, i) =>
  makeSeries({ tvId: i + 1, voteAverage: (i + 1) / 10 })
)
const RELATIVE = { high: 1.5, mid: 0.2 }

function renderScale(value = makeTvDataValue({ rows })) {
  const seen: RatingScale[] = []
  function Probe() {
    seen.push(useRatingScale())
    return null
  }
  render(
    <TvDataTestProvider value={value}>
      <Probe />
    </TvDataTestProvider>
  )
  return () => seen[seen.length - 1]
}

// Another tab saved the settings (an own write fires no storage event)
function otherTabWrites(settings: Record<string, unknown> | null) {
  const newValue = settings && JSON.stringify(settings)
  if (newValue == null) localStorage.removeItem(SETTINGS_KEY)
  else localStorage.setItem(SETTINGS_KEY, newValue)
  window.dispatchEvent(
    new StorageEvent('storage', { key: SETTINGS_KEY, newValue, storageArea: localStorage })
  )
}

it('fixed by default', () => {
  const scale = renderScale()
  expect(scale()).toBe(FIXED_RATING_SCALE)
})

it("relative: cutoffs from the library; this tab's change applies at once", () => {
  const scale = renderScale()
  act(() => setRatingTiers('relative'))
  expect(scale()).toEqual(RELATIVE)
  act(() => setRatingTiers('fixed'))
  expect(scale()).toBe(FIXED_RATING_SCALE)
})

it('follows another tab, including a reset', () => {
  const scale = renderScale()
  act(() => otherTabWrites({ ratingTiers: 'relative' }))
  expect(scale()).toEqual(RELATIVE)
  act(() => otherTabWrites(null))
  expect(scale()).toBe(FIXED_RATING_SCALE)
})

it('relative while data is loading → fixed', () => {
  setRatingTiers('relative')
  const scale = renderScale(makeTvDataValue({ status: 'loading' }))
  expect(scale()).toBe(FIXED_RATING_SCALE)
})
