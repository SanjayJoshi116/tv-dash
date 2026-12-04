// @vitest-environment jsdom
import { it, expect, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { OpenProgressChip } from './OpenProgressChip'
import { TvDataStoreContext, type TvDataState } from '../context/useTvDataContext'
import type { ExternalStore } from '../hooks/useStoreSelector'

afterEach(cleanup)

// A store whose snapshot the test replaces
function progressStore(openProgress: { name: string; percent: number } | null) {
  let snapshot = { openProgress } as unknown as TvDataState
  const listeners = new Set<() => void>()
  const store: ExternalStore<TvDataState> = {
    subscribe: (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    getSnapshot: () => snapshot,
  }
  const set = (p: { name: string; percent: number } | null) => {
    snapshot = { openProgress: p } as unknown as TvDataState
    listeners.forEach((l) => l())
  }
  return { store, set }
}

it('shows the name and percent; the live region names the file only (no per-percent announcements)', () => {
  const s = progressStore({ name: 'big.csv', percent: 42 })
  render(
    <TvDataStoreContext.Provider value={s.store}>
      <OpenProgressChip aboveBottomNav={false} />
    </TvDataStoreContext.Provider>
  )
  expect(screen.getByRole('status').textContent).toBe('Reading big.csv…')
  const label = document.getElementById('file-open-progress-label')!
  expect(label.textContent).toBe('Reading big.csv… 42%')
  expect(label.getAttribute('aria-hidden')).toBe('true')
})

it('nothing while no file is being parsed', () => {
  const s = progressStore(null)
  render(
    <TvDataStoreContext.Provider value={s.store}>
      <OpenProgressChip aboveBottomNav={false} />
    </TvDataStoreContext.Provider>
  )
  expect(document.getElementById('file-open-progress')).toBeNull()
})

it('sits above the bottom nav on phones', () => {
  const s = progressStore({ name: 'big.csv', percent: 1 })
  const { rerender } = render(
    <TvDataStoreContext.Provider value={s.store}>
      <OpenProgressChip aboveBottomNav={false} />
    </TvDataStoreContext.Provider>
  )
  expect(document.getElementById('file-open-progress')!.style.insetBlockEnd).toBe('16px')
  rerender(
    <TvDataStoreContext.Provider value={s.store}>
      <OpenProgressChip aboveBottomNav />
    </TvDataStoreContext.Provider>
  )
  expect(document.getElementById('file-open-progress')!.style.insetBlockEnd).toBe('76px')
})
