// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { WatchPicker } from './WatchPicker'
import { makeSeries } from '../../utils/series.fixture'
import { stubMatchMedia } from '../../hooks/matchMedia.fixture'
import { THEMES } from '../../themes'
import { FIXED_RATING_SCALE } from '../../constants/colors'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// Two not-started shows, so a new draw always changes the suggestion
const data = [
  makeSeries({ tvId: 1, name: 'Short One', episodesWatched: 0, episodeRuntime: 25 }),
  makeSeries({ tvId: 2, name: 'Long One', episodesWatched: 0, episodeRuntime: 60 }),
]

const picker = () => (
  <WatchPicker
    open
    onClose={() => {}}
    data={data}
    theme={THEMES['Default Dark']}
    ratingScale={FIXED_RATING_SCALE}
    go={vi.fn()}
  />
)

const budget = () => document.getElementById('picker-budget')
const selectedBudget = () =>
  budget()?.querySelector('.ant-segmented-item-selected')?.textContent ?? null
const suggestion = () => document.querySelector('#picker-suggestion h4')?.textContent ?? null

describe('WatchPicker time budget', () => {
  it('is present and starts at Any time', () => {
    stubMatchMedia(false)
    render(picker())
    expect(budget()).toBeTruthy()
    expect(budget()?.getAttribute('aria-label')).toBe('Time I have')
    expect(selectedBudget()).toBe('Any time')
  })

  it('a change selects it and draws again', () => {
    stubMatchMedia(false)
    render(picker())
    const before = suggestion()
    expect(before).toBeTruthy()
    fireEvent.click(screen.getByText('30m'))
    expect(selectedBudget()).toBe('30m')
    expect(suggestion()).toBeTruthy()
    expect(suggestion()).not.toBe(before)
  })
})

// 0.4.241 (watch-picker "Time budget fits a phone")
describe('WatchPicker time budget labels per width', () => {
  const labels = () =>
    [...(budget()?.querySelectorAll('.ant-segmented-item-label') ?? [])].map((l) => l.textContent)

  it.each([
    [360, ['Any', '30m', '1h', 'Evening']],
    [1280, ['Any time', '30m', '1h', 'An evening']],
  ])('at %ipx: %j', (width, expected) => {
    stubMatchMedia(false, { width })
    render(picker())
    expect(labels()).toEqual(expected)
  })
})
