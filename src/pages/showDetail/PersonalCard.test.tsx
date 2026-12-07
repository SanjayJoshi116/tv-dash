// @vitest-environment jsdom
// "Your take" keys on Show Detail (browser side: e2e personal / shortcuts specs)
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { PersonalCard } from './PersonalCard'
import { makeSeries } from '../../utils/series.fixture'
import { stubMatchMedia } from '../../hooks/matchMedia.fixture'
import { THEMES } from '../../themes'
import type { PersonalEntry } from '../../types/personal'

beforeEach(() => stubMatchMedia())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const renderCard = (entry: PersonalEntry | undefined, notesLoaded = true) => {
  const onChange = vi.fn()
  render(
    <PersonalCard
      series={makeSeries()}
      entry={entry}
      onChange={onChange}
      notesLoaded={notesLoaded}
      theme={THEMES['Default Dark']}
    />
  )
  return onChange
}

const press = (key: string, target: Element = document.body) => fireEvent.keyDown(target, { key })

it('f toggles favorite, as the button would', () => {
  const onChange = renderCard(undefined)
  press('f')
  expect(onChange).toHaveBeenLastCalledWith({ favorite: true })
  cleanup()
  const onChange2 = renderCard({ favorite: true, updatedAt: 1 })
  press('f')
  expect(onChange2).toHaveBeenLastCalledWith({ favorite: false })
})

it('1–5 set the rating in whole stars (stored 1–10)', () => {
  const onChange = renderCard(undefined)
  press('1')
  expect(onChange).toHaveBeenLastCalledWith({ myRating: 2 })
  press('4')
  expect(onChange).toHaveBeenLastCalledWith({ myRating: 8 })
  press('5')
  expect(onChange).toHaveBeenLastCalledWith({ myRating: 10 })
})

it('n focuses notes; then keys type instead of acting', () => {
  const onChange = renderCard(undefined)
  press('n')
  const notes = document.getElementById('personal-notes')
  expect(document.activeElement).toBe(notes)
  press('f', notes!)
  expect(onChange).not.toHaveBeenCalled()
})

it('n does nothing while notes load', () => {
  renderCard(undefined, false)
  press('n')
  expect(document.activeElement).not.toBe(document.getElementById('personal-notes'))
})

it('no key for Dropped; modifiers are ignored', () => {
  const onChange = renderCard(undefined)
  press('d')
  fireEvent.keyDown(document.body, { key: 'f', ctrlKey: true })
  fireEvent.keyDown(document.body, { key: '4', altKey: true })
  expect(onChange).not.toHaveBeenCalled()
})
