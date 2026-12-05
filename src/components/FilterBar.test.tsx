// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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
const filters: Filters = { ...DEFAULT_FILTERS, genres: ['Drama', 'Crime'], statuses: ['Ended'] }

const bar = (onChange = vi.fn()) =>
  render(
    <FilterBar
      data={data}
      filters={filters}
      onChange={onChange}
      resultCount={0}
      onExport={() => {}}
    />
  )

it('closing a chip removes only that filter', () => {
  stubMatchMedia(true) // every breakpoint matches → desktop layout
  const onChange = vi.fn()
  const { container } = bar(onChange)
  const drama = [...container.querySelectorAll('.ant-tag')].find((t) => t.textContent === 'Drama')!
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

it('partial data (a big file still loading): no total, export off', () => {
  stubMatchMedia(true)
  render(
    <FilterBar
      data={data}
      filters={filters}
      onChange={vi.fn()}
      resultCount={2}
      onExport={() => {}}
      partial
    />
  )
  expect(document.getElementById('shows-result-count')!.textContent).toBe(
    '2 so far · loading more…'
  )
  expect(screen.getByRole('button', { name: /Export 2 shows as CSV/ })).toHaveProperty(
    'disabled',
    true
  )
})

it('phones: search + "Filters (n)" button (search not counted), controls in a drawer', () => {
  stubMatchMedia(false) // no breakpoint matches → below sm
  bar()
  expect(screen.getByRole('button', { name: /Filters \(2\)/ })).toBeTruthy()
  expect(document.getElementById('shows-search')).toBeTruthy()
  expect(document.getElementById('shows-more-filters')).toBeNull()
  expect(document.getElementById('shows-genre-filter')).toBeNull() // drawer closed
})

// v0.4.129: "Did you mean <name>?" in the search suggestions
describe('search: did you mean', () => {
  const shows = [makeSeries({ tvId: 3, name: 'Fraction' }), makeSeries({ tvId: 4, name: 'Huge' })]
  function Harness({ onOpenShow }: { onOpenShow?: (tvId: number) => void }) {
    const [f, setF] = useState<Filters>(DEFAULT_FILTERS)
    return (
      <MemoryRouter>
        <FilterBar
          data={shows}
          filters={f}
          onChange={setF}
          resultCount={0}
          onExport={() => {}}
          onOpenShow={onOpenShow}
        />
      </MemoryRouter>
    )
  }
  const type = (text: string) => {
    const input = document.getElementById('shows-search') as HTMLInputElement
    fireEvent.change(input, { target: { value: text } })
    return input
  }
  const dymOption = () =>
    [...document.querySelectorAll('.ant-select-item-option')].find((o) =>
      o.textContent?.startsWith('Did you mean')
    )

  const arrowDown = (input: HTMLInputElement) =>
    fireEvent.keyDown(input, { key: 'ArrowDown', keyCode: 40 })
  const enter = (input: HTMLInputElement) => fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 })
  const isActive = (el: Element | undefined) =>
    !!el?.classList.contains('ant-select-item-option-active')

  it('a typo → a link to the show, after the other suggestions; arrow + Enter opens it, the search text stays', async () => {
    stubMatchMedia(true)
    const onOpenShow = vi.fn()
    render(<Harness onOpenShow={onOpenShow} />)
    const input = type('fractoin')
    await waitFor(() => expect(dymOption()).toBeDefined())
    const option = dymOption()!
    expect(option.textContent).toBe('Did you mean Fraction?')
    expect(option.querySelector('a')?.getAttribute('href')).toBe('/shows/3')
    // AutoComplete has no active option until the pointer or an arrow key picks one
    arrowDown(input)
    await waitFor(() => expect(isActive(dymOption())).toBe(true))
    enter(input)
    await waitFor(() => expect(onOpenShow).toHaveBeenCalledWith(3))
    expect(input.value).toBe('fractoin')
  })

  // v0.4.132: the pointer resting where the option appeared makes it active; Enter then means "search"
  it('active only under the pointer → Enter keeps the search and opens nothing', async () => {
    stubMatchMedia(true)
    const onOpenShow = vi.fn()
    render(<Harness onOpenShow={onOpenShow} />)
    const input = type('fractoin')
    await waitFor(() => expect(dymOption()).toBeDefined())
    arrowDown(input)
    fireEvent.mouseMove(dymOption()!) // the pointer takes over after the arrow key
    await waitFor(() => expect(isActive(dymOption())).toBe(true))
    enter(input)
    expect(onOpenShow).not.toHaveBeenCalled()
    expect(input.value).toBe('fractoin')
  })

  it('an exact name match → none', async () => {
    stubMatchMedia(true)
    render(<Harness onOpenShow={vi.fn()} />)
    type('frac')
    await waitFor(() => expect(document.querySelector('.ant-select-item-option')).toBeTruthy())
    expect(dymOption()).toBeUndefined()
  })

  it('no onOpenShow → none', () => {
    stubMatchMedia(true)
    render(<Harness />)
    type('fractoin')
    // No suggestion at all for this text, so no dropdown to wait for
    expect(dymOption()).toBeUndefined()
  })
})
