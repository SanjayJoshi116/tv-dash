// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { PersonalProvider } from './PersonalProvider'
import { TIMING } from '../constants/motion'
import { personalProbe } from './personal.fixture'
import { PERSONAL_KEY, readPersonalRaw } from '../utils/settings'
import { parsePersonal, personalEntry } from '../utils/personal'
import { tvId } from '../utils/series.fixture'

// `api` is the latest value the provider handed out
const { Probe, api } = personalProbe()

const stored = () => parsePersonal(readPersonalRaw())
const otherTabWrites = (value: object) => {
  localStorage.setItem(PERSONAL_KEY, JSON.stringify(value))
  act(() => {
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: PERSONAL_KEY,
        newValue: JSON.stringify(value),
        storageArea: localStorage,
      })
    )
  })
}

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('a favorite / rating applies and saves at once', () => {
  render(
    <PersonalProvider>
      <Probe />
    </PersonalProvider>
  )
  act(() => api.update(tvId(1), { favorite: true, myRating: 8 }))
  expect(personalEntry(api.entries, tvId(1))).toMatchObject({ favorite: true, myRating: 8 })
  expect(personalEntry(stored(), tvId(1))).toMatchObject({ favorite: true, myRating: 8 })
})

it('marks keep their identity while only a note changes (lists do not re-render)', () => {
  render(
    <PersonalProvider>
      <Probe />
    </PersonalProvider>
  )
  act(() => api.update(tvId(1), { favorite: true }))
  const marks = api.marks
  act(() => api.update(tvId(1), { notes: 'typing' }))
  expect(api.marks).toBe(marks)
  expect(personalEntry(api.entries, tvId(1))).toMatchObject({ favorite: true, notes: 'typing' })
  expect(personalEntry(api.marks, tvId(1))?.notes).toBeUndefined()
  act(() => api.update(tvId(1), { myRating: 6 }))
  expect(api.marks).not.toBe(marks)
})

it('notes apply at once, save after the delay, and flush on unmount', () => {
  const { unmount } = render(
    <PersonalProvider>
      <Probe />
    </PersonalProvider>
  )
  act(() => api.update(tvId(1), { notes: 'hel' }))
  act(() => api.update(tvId(1), { notes: 'hello' }))
  expect(personalEntry(api.entries, tvId(1))?.notes).toBe('hello')
  expect(personalEntry(stored(), tvId(1))).toBeUndefined()
  act(() => {
    vi.advanceTimersByTime(TIMING.notesSave)
  })
  expect(personalEntry(stored(), tvId(1))?.notes).toBe('hello')

  act(() => api.update(tvId(2), { notes: 'pending' }))
  unmount()
  expect(personalEntry(stored(), tvId(2))?.notes).toBe('pending')
})

it("another tab's save applies, except a note still being typed here", () => {
  render(
    <PersonalProvider>
      <Probe />
    </PersonalProvider>
  )
  act(() => api.update(tvId(1), { notes: 'typing' }))
  otherTabWrites({ '1': { notes: 'theirs', updatedAt: 1 }, '2': { favorite: true, updatedAt: 1 } })
  expect(personalEntry(api.entries, tvId(1))?.notes).toBe('typing')
  expect(personalEntry(api.entries, tvId(2))?.favorite).toBe(true)
})

it("saving one show keeps another tab's edit of a different show", () => {
  render(
    <PersonalProvider>
      <Probe />
    </PersonalProvider>
  )
  // Written by another tab without this tab having seen it yet
  localStorage.setItem(PERSONAL_KEY, JSON.stringify({ '5': { dropped: true, updatedAt: 1 } }))
  act(() => api.update(tvId(1), { favorite: true }))
  expect(personalEntry(stored(), tvId(5))?.dropped).toBe(true)
  expect(personalEntry(stored(), tvId(1))?.favorite).toBe(true)
})

it('import merges (newer wins) and clearAll removes everything', async () => {
  render(
    <PersonalProvider>
      <Probe />
    </PersonalProvider>
  )
  act(() => api.update(tvId(1), { notes: 'mine' }))
  let counts: { added: number; updated: number } | undefined
  await act(async () => {
    counts = await api.importData(
      parsePersonal({ '1': { notes: 'old', updatedAt: 1 }, '3': { favorite: true, updatedAt: 1 } })
    )
  })
  expect(counts).toEqual({ added: 1, updated: 0 })
  expect(personalEntry(stored(), tvId(1))?.notes).toBe('mine')
  await act(async () => {
    await api.clearAll()
  })
  expect(Object.keys(api.entries)).toEqual([])
  expect(localStorage.getItem(PERSONAL_KEY)).toBeNull()
})

it('a pending note is saved on pagehide (tab closed / reloaded before the delay)', () => {
  render(
    <PersonalProvider>
      <Probe />
    </PersonalProvider>
  )
  act(() => api.update(tvId(4), { notes: 'quick' }))
  window.dispatchEvent(new Event('pagehide'))
  expect(personalEntry(stored(), tvId(4))?.notes).toBe('quick')
})
