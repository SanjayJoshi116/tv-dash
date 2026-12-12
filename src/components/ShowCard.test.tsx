// @vitest-environment jsdom
// 0.4.241: the rating badge sits in the poster's top-right corner. antd Badge used to hand its
// `style` to the custom count, so the badge fell into the flow at the bottom left; the position now
// lives on a wrapper (lint-fenced in eslint.config). jsdom has no layout: the wrapper's style is
// what the bug dropped, so it's what this checks.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { cleanup, render } from '@testing-library/react'
import { ShowCard } from './ShowCard'
import { makeSeries } from '../utils/series.fixture'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'
import { FIXED_RATING_SCALE } from '../constants/colors'
import type { TvSeries } from '../types/series'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const card = (series: TvSeries) => {
  stubMatchMedia(false)
  render(
    <MemoryRouter>
      <ShowCard series={series} ratingScale={FIXED_RATING_SCALE} />
    </MemoryRouter>
  )
  return document.querySelector<HTMLElement>('.show-card-rating')
}

describe('ShowCard rating badge', () => {
  it('a rated show: the rating sits in the top-right corner (absolute, top + right)', () => {
    const badge = card(makeSeries({ tvId: 1, voteAverage: 8.5 }))
    expect(badge).toBeTruthy()
    expect(badge?.textContent).toContain('8.5')
    expect(badge?.style.position).toBe('absolute')
    expect(badge?.style.top).not.toBe('')
    expect(badge?.style.right).not.toBe('')
  })

  it('an unrated show has no badge', () => {
    expect(card(makeSeries({ tvId: 2, voteAverage: null }))).toBeNull()
  })
})
