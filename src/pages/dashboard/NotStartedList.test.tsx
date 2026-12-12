// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NotStartedList } from './NotStartedList'
import { makeSeries } from '../../utils/series.fixture'
import { stubMatchMedia } from '../../hooks/matchMedia.fixture'
import { THEMES } from '../../themes'
import { showsLink } from '../../utils/showsLink'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('NotStartedList: View all', () => {
  it('opens Shows filtered to Not started + Not dropped (the same shows as the list)', () => {
    stubMatchMedia(false)
    const go = vi.fn()
    render(
      <MemoryRouter>
        <NotStartedList
          shows={[makeSeries({ tvId: 1, name: 'Fresh', episodesWatched: 0, totalEpisodes: 10 })]}
          theme={THEMES['Default Dark']}
          go={go}
        />
      </MemoryRouter>
    )
    fireEvent.click(screen.getByRole('button', { name: 'View all' }))
    expect(go).toHaveBeenCalledWith(showsLink({ progress: 'notStarted', mine: 'notDropped' }))
  })
})
