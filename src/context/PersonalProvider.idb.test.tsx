// @vitest-environment jsdom
// PersonalProvider with notes in IndexedDB (fake-indexeddb) — the plain PersonalProvider.test.tsx
// runs without IndexedDB, i.e. the localStorage fallback.
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { IDBFactory } from 'fake-indexeddb'
import { PersonalProvider } from './PersonalProvider'
import { TIMING } from '../constants/motion'
import { personalProbe } from './personal.fixture'
import { NOTES_PENDING_KEY, PERSONAL_KEY, readPersonalRaw } from '../utils/settings'
import { personalEntry } from '../utils/personal'
import { readAllNotes, writeNote } from '../utils/notesStore'
import { tvId } from '../utils/series.fixture'

const { seen, Probe, api } = personalProbe()
const storedRaw = () => readPersonalRaw() as Record<string, Record<string, unknown>>

// In-process BroadcastChannel: every instance with the same name gets the others' messages
class FakeChannel {
  static all = new Set<FakeChannel>()
  onmessage: ((e: MessageEvent) => void) | null = null
  constructor(readonly name: string) {
    FakeChannel.all.add(this)
  }
  postMessage(data: unknown) {
    for (const c of FakeChannel.all)
      if (c !== this && c.name === this.name) c.onmessage?.({ data } as MessageEvent)
  }
  close() {
    FakeChannel.all.delete(this)
  }
}

beforeEach(() => {
  localStorage.clear()
  seen.length = 0
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.stubGlobal('BroadcastChannel', FakeChannel)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const mount = async () => {
  render(
    <PersonalProvider>
      <Probe />
    </PersonalProvider>
  )
  await waitFor(() => expect(api.notesLoaded).toBe(true))
}

it('migrates old-format notes to IndexedDB and strips them from localStorage', async () => {
  localStorage.setItem(
    PERSONAL_KEY,
    JSON.stringify({
      '1': { favorite: true, notes: 'one', updatedAt: 10 },
      '2': { notes: 'two', updatedAt: 11 },
    })
  )
  await mount()
  expect(personalEntry(api.entries, tvId(1))).toMatchObject({ favorite: true, notes: 'one' })
  expect(personalEntry(api.entries, tvId(2))?.notes).toBe('two')
  expect(await readAllNotes()).toEqual({
    '1': { text: 'one', updatedAt: 10 },
    '2': { text: 'two', updatedAt: 11 },
  })
  expect(storedRaw()).toEqual({ '1': { favorite: true, updatedAt: 10 } })
})

it('a failed move keeps the notes in localStorage and shows them', async () => {
  localStorage.setItem(PERSONAL_KEY, JSON.stringify({ '1': { notes: 'one', updatedAt: 10 } }))
  vi.stubGlobal('indexedDB', undefined)
  await mount()
  expect(personalEntry(api.entries, tvId(1))?.notes).toBe('one')
  expect(storedRaw()['1']!.notes).toBe('one')
})

it('an older IndexedDB note loses to a newer old-format one; a second run changes nothing', async () => {
  await writeNote(1, { text: 'older', updatedAt: 5 })
  localStorage.setItem(PERSONAL_KEY, JSON.stringify({ '1': { notes: 'newer', updatedAt: 9 } }))
  await mount()
  expect(personalEntry(api.entries, tvId(1))?.notes).toBe('newer')
  cleanup()
  seen.length = 0
  await mount()
  expect(personalEntry(api.entries, tvId(1))?.notes).toBe('newer')
  expect((await readAllNotes())?.['1']).toEqual({ text: 'newer', updatedAt: 9 })
})

it('notes save to IndexedDB after the delay; marks stay in localStorage without notes', async () => {
  await mount()
  act(() => api.update(tvId(3), { favorite: true, notes: 'hello' }))
  await act(async () => {
    await new Promise((r) => setTimeout(r, TIMING.notesSave + 50))
  })
  await waitFor(async () => expect((await readAllNotes())?.['3']?.text).toBe('hello'))
  expect(storedRaw()['3']).toEqual({ favorite: true, updatedAt: expect.any(Number) })
})

it('pagehide writes pending notes to the pending key; the next load folds them in', async () => {
  await mount()
  act(() => api.update(tvId(4), { notes: 'quick' }))
  window.dispatchEvent(new Event('pagehide'))
  expect(JSON.parse(localStorage.getItem(NOTES_PENDING_KEY)!)['4'].text).toBe('quick')
  cleanup()
  seen.length = 0
  await mount()
  expect(personalEntry(api.entries, tvId(4))?.notes).toBe('quick')
  await waitFor(() => expect(localStorage.getItem(NOTES_PENDING_KEY)).toBeNull())
})

it("another tab's note arrives via the channel, except while this tab's note is pending", async () => {
  await mount()
  const other = new FakeChannel('tvdash-notes')
  act(() => other.postMessage({ tvId: 7, note: { text: 'from B', updatedAt: 1 } }))
  expect(personalEntry(api.entries, tvId(7))?.notes).toBe('from B')
  act(() => api.update(tvId(8), { notes: 'typing' }))
  act(() => other.postMessage({ tvId: 8, note: { text: 'theirs', updatedAt: 1 } }))
  expect(personalEntry(api.entries, tvId(8))?.notes).toBe('typing')
  other.close()
})

it('a note that cannot be saved is reported and kept on screen', async () => {
  await mount()
  // IndexedDB goes away after the load (e.g. storage evicted / blocked)
  vi.stubGlobal('indexedDB', undefined)
  act(() => api.update(tvId(9), { notes: 'lost?' }))
  await act(async () => {
    await new Promise((r) => setTimeout(r, TIMING.notesSave + 50))
  })
  await waitFor(() => expect(document.body.textContent).toContain("Couldn't save your note"))
  expect(personalEntry(api.entries, tvId(9))?.notes).toBe('lost?')
})

it('export-style import splits marks and notes; clearAll empties both stores', async () => {
  await mount()
  await act(async () => {
    await api.importData({ '5': { favorite: true, notes: 'imported', updatedAt: 3 } })
  })
  expect(storedRaw()['5']).toEqual({ favorite: true, updatedAt: 3 })
  expect((await readAllNotes())?.['5']?.text).toBe('imported')
  await act(async () => {
    await api.clearAll()
  })
  expect(Object.keys(api.entries)).toEqual([])
  expect(await readAllNotes()).toEqual({})
})
