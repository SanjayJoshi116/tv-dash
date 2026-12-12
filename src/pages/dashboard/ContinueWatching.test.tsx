// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ContinueWatching } from './ContinueWatching'
import { isoDate, makeSeries } from '../../utils/series.fixture'
import { stubMatchMedia } from '../../hooks/matchMedia.fixture'
import { THEMES } from '../../themes'
import { showsLink } from '../../utils/showsLink'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// In progress (4 / 10); the last episode aired 2026-05-10
const show = (tvId: number, name: string, lastWatched: string | null) =>
  makeSeries({
    tvId,
    name,
    episodesWatched: 4,
    totalEpisodes: 10,
    lastEpisodeAirDate: isoDate('2026-05-10'),
    lastWatched: lastWatched == null ? null : isoDate(lastWatched),
  })

const section = (newCount: number, go = vi.fn()) =>
  render(
    <MemoryRouter>
      <ContinueWatching
        shows={[show(1, 'Fresh Show', '2026-03-01'), show(2, 'Caught Up', '2026-05-12')]}
        order="mostWatched"
        onOrderChange={() => {}}
        theme={THEMES['Default Dark']}
        go={go}
        newCount={newCount}
      />
    </MemoryRouter>
  )

const link = (name: string) =>
  screen.getAllByRole('link').find((a) => a.getAttribute('aria-label')?.startsWith(name))

describe('ContinueWatching: new episodes', () => {
  it('tags a show whose last episode aired after it was last watched, and says so to AT', () => {
    stubMatchMedia(false)
    section(1)
    const fresh = link('Fresh Show')
    expect(fresh?.textContent).toContain('New episodes')
    expect(fresh?.getAttribute('aria-label')).toMatch(/, new episodes$/)
    const caughtUp = link('Caught Up')
    expect(caughtUp?.textContent).not.toContain('New episodes')
    expect(caughtUp?.getAttribute('aria-label')).not.toMatch(/new episodes/)
  })

  it('the header counts every show with new episodes (passed in, beyond the listed ones)', () => {
    stubMatchMedia(false)
    section(3)
    expect(document.getElementById('continue-new-count')?.textContent).toBe('· 3 with new episodes')
  })

  it('no count at 0', () => {
    stubMatchMedia(false)
    section(0)
    expect(document.getElementById('continue-new-count')).toBeNull()
  })
})

describe('ContinueWatching: View all', () => {
  it('opens Shows filtered to In progress + Not dropped (the same shows as the cards)', () => {
    stubMatchMedia(false)
    const go = vi.fn()
    section(0, go)
    fireEvent.click(screen.getByRole('button', { name: 'View all' }))
    expect(go).toHaveBeenCalledWith(showsLink({ progress: 'inProgress', mine: 'notDropped' }))
  })
})
