// @vitest-environment jsdom
import { it, expect, afterEach, beforeEach, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { StatCard } from './StatCard'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'
import { tvId } from '../utils/series.fixture'

// Reduced motion on (every query matches): no count-up, final values at once
beforeEach(() => {
  stubMatchMedia(true)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const tile = (props: Partial<Parameters<typeof StatCard>[0]> = {}) =>
  render(
    <MemoryRouter>
      <StatCard
        title="Years Watched"
        value={1.23456}
        precision={2}
        suffix="y"
        color="#ccc"
        prefix={<span>i</span>}
        shadow="none"
        compact
        {...props}
      />
    </MemoryRouter>
  )

it('compact hover text uses precision + suffix; assistive text is title + exact value', () => {
  const { container } = tile()
  expect(container.querySelector('[title="1.23 y"]')).toBeTruthy()
  expect(screen.getByText('Years Watched: 1.23 y')).toBeTruthy()
})

it('a hover override replaces the default hover text', () => {
  const { container } = tile({ hover: '72 h · 4,350 min · 0.01 years' })
  expect(container.querySelector('[title="72 h · 4,350 min · 0.01 years"]')).toBeTruthy()
})

it('info: a labelled button whose tooltip shows on focus', async () => {
  tile({ info: 'Episodes watched divided by total episodes.' })
  const button = screen.getByRole('button', { name: 'About Years Watched' })
  fireEvent.focus(button)
  await waitFor(() =>
    expect(screen.getByText('Episodes watched divided by total episodes.')).toBeTruthy()
  )
})

it('to: the tile is a labelled link; an unknown value is not', () => {
  const { unmount } = tile({
    title: 'Top Genre',
    value: 'Drama',
    precision: undefined,
    suffix: undefined,
    to: '/shows?genre=Drama',
  })
  const link = screen.getByRole('link', { name: 'Top Genre: Drama — view shows' })
  expect(link.getAttribute('href')).toBe('/shows?genre=Drama')
  unmount()
  tile({
    title: 'Top Genre',
    value: '–',
    precision: undefined,
    suffix: undefined,
    to: '/shows?genre=x',
  })
  expect(screen.queryByRole('link')).toBeNull()
})

it('showId: the tile opens the show (a hoverable card); it wins over to; an unknown value is no link', () => {
  const { container, unmount } = tile({
    title: 'Most-Watched Show',
    value: 'Dark',
    precision: undefined,
    suffix: undefined,
    showId: tvId(7),
    to: '/shows',
    toLabel: 'open show',
  })
  const link = screen.getByRole('link', { name: 'Most-Watched Show: Dark — open show' })
  expect(link.getAttribute('href')).toBe('/shows/7')
  expect(container.querySelector('.ant-card-hoverable')).toBeTruthy()
  unmount()
  const { container: unknown } = tile({
    title: 'Most-Watched Show',
    value: '–',
    precision: undefined,
    suffix: undefined,
    showId: tvId(7),
  })
  expect(screen.queryByRole('link')).toBeNull()
  expect(unknown.querySelector('.ant-card-hoverable')).toBeNull()
})

it('a 3-digit color still tints the border and badge', () => {
  const { container } = tile({ color: '#ccc' })
  const card = container.querySelector<HTMLElement>('.ant-card')!
  // One side: jsdom drops the `border` shorthand once `borderTop` overrides it
  expect(card.style.borderLeftColor).toBe('rgba(204, 204, 204, 0.25)')
  const badge = container.querySelector<HTMLElement>('[aria-hidden="true"]')!
  expect(badge.style.background).toContain('rgba(204, 204, 204, 0.13)')
})
