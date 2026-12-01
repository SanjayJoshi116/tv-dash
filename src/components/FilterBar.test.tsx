// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { FilterBar } from './FilterBar'
import { DEFAULT_FILTERS } from '../utils/showFilters'
import { makeSeries } from '../utils/series.fixture'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'
import type { Filters } from '../types/filters'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const data = [
  makeSeries({ tvId: 1, genres: ['Drama'], status: 'Ended' }),
  makeSeries({ tvId: 2, genres: ['Crime'], status: 'Ended' }),
]
const filters: Filters = { ...DEFAULT_FILTERS, genres: ['Drama', 'Crime'], status: 'Ended' }

const bar = (onChange = vi.fn()) =>
  render(<FilterBar data={data} filters={filters} onChange={onChange} resultCount={0} onExport={() => {}} />)

it('closing a chip removes only that filter', () => {
  stubMatchMedia(true) // every breakpoint matches → desktop layout
  const onChange = vi.fn()
  const { container } = bar(onChange)
  const drama = [...container.querySelectorAll('.ant-tag')].find(t => t.textContent === 'Drama')!
  fireEvent.click(drama.querySelector('.ant-tag-close-icon')!)
  expect(onChange).toHaveBeenCalledWith({ ...filters, genres: ['Crime'] })
})

it('the result count is a polite live region', () => {
  stubMatchMedia(true)
  bar()
  const region = document.getElementById('shows-result-count')!
  expect(region.getAttribute('aria-live')).toBe('polite')
  expect(region.textContent).toBe('0 of 2 shows')
})

it('phones: search + "Filters (n)" button (search not counted), controls in a drawer', () => {
  stubMatchMedia(false) // no breakpoint matches → below sm
  bar()
  expect(screen.getByRole('button', { name: /Filters \(2\)/ })).toBeTruthy()
  expect(document.getElementById('shows-search')).toBeTruthy()
  expect(document.getElementById('shows-more-filters')).toBeNull()
  expect(document.getElementById('shows-genre-filter')).toBeNull() // drawer closed
})
