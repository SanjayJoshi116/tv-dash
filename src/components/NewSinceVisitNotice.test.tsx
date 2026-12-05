// @vitest-environment jsdom
import { it, expect, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { NewSinceVisitNotice, SINCE_VISIT_NAMED } from './NewSinceVisitNotice'
import { makeSeries, tvId } from '../utils/series.fixture'

afterEach(cleanup)

const data = Array.from({ length: 8 }, (_, i) => makeSeries({ tvId: i + 1, name: `Show ${i + 1}` }))
const ids = (...n: number[]) => n.map(tvId)

function renderNotice(change: Parameters<typeof NewSinceVisitNotice>[0]['change']) {
  return render(
    <MemoryRouter>
      <NewSinceVisitNotice change={change} data={data} />
    </MemoryRouter>
  )
}

it('says what changed and links the new / updated shows', () => {
  renderNotice({ added: ids(2), updated: ids(5), removed: ids(9) })
  expect(
    screen.getByText('New since your last visit: 1 show added, 1 updated, 1 removed')
  ).toBeTruthy()
  expect(
    screen.getByRole('link', { name: 'Show 2: new since your last visit' }).getAttribute('href')
  ).toBe('/shows/2')
  expect(screen.getByRole('link', { name: 'Show 5: updated since your last visit' })).toBeTruthy()
})

it(`names at most ${SINCE_VISIT_NAMED} shows and counts the rest`, () => {
  renderNotice({ added: ids(1, 2, 3, 4, 5, 6, 7), updated: [], removed: [] })
  expect(screen.getAllByRole('link')).toHaveLength(SINCE_VISIT_NAMED)
  expect(screen.getByText(/and 2 others/)).toBeTruthy()
})

it('dismissed → gone', () => {
  renderNotice({ added: ids(1), updated: [], removed: [] })
  fireEvent.click(screen.getByRole('button', { name: /close/i }))
  expect(screen.queryByText(/New since your last visit/)).toBeNull()
})
