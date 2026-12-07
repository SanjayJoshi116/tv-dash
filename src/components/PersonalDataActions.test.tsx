// @vitest-environment jsdom
// The Data panel's personal-data section: backup and persistence status (browser side: e2e personal)
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PersonalDataActions } from './PersonalDataActions'
import { PersonalProvider } from '../context/PersonalProvider'
import { PERSONAL_BACKUP_KEY, PERSONAL_KEY } from '../utils/settings'
import { stubStoragePersistence } from '../utils/storagePersistence.fixture'
import { DAY_MS } from '../utils/format'

vi.mock('../utils/download', () => ({ downloadBlob: vi.fn() }))

const renderPanel = async () => {
  render(
    <PersonalProvider>
      <PersonalDataActions />
    </PersonalProvider>
  )
  await act(async () => {}) // isPersisted + notes load
}
const text = (id: string) => document.getElementById(id)?.textContent ?? null

beforeEach(() => {
  localStorage.clear()
  // Notes are known: the reminder stays out of these cases (persist asked already)
  localStorage.setItem(PERSONAL_BACKUP_KEY, JSON.stringify({ persistAsked: true }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('kept by the browser', async () => {
  stubStoragePersistence({ persisted: true })
  await renderPanel()
  expect(text('personal-persist-status')).toBe('Kept by the browser')
  expect(document.getElementById('personal-persist')).toBeNull()
})

it('not kept: says so, with a control to ask again', async () => {
  stubStoragePersistence({ persisted: false })
  await renderPanel()
  expect(text('personal-persist-status')).toBe('May be cleared — export a backup')
  fireEvent.click(screen.getByRole('button', { name: 'Ask the browser to keep it' }))
  await act(async () => {})
  expect(text('personal-persist-status')).toBe('Kept by the browser')
})

it('the browser cannot tell: no persistence line', async () => {
  stubStoragePersistence({ supported: false })
  await renderPanel()
  expect(text('personal-persist-status')).toBeNull()
})

it('no backup yet → export → "Last backup today"; later edits count as changed', async () => {
  stubStoragePersistence({ persisted: true })
  const now = Date.now()
  localStorage.setItem(
    PERSONAL_KEY,
    JSON.stringify({ '1': { favorite: true, updatedAt: now - DAY_MS } })
  )
  await renderPanel()
  expect(text('personal-backup-status')).toBe('No backup yet')
  fireEvent.click(screen.getByRole('button', { name: /Export my notes/ }))
  expect(text('personal-backup-status')).toBe('Last backup today')
})

it('an old backup with edits since', async () => {
  stubStoragePersistence({ persisted: true })
  const now = Date.now()
  localStorage.setItem(
    PERSONAL_BACKUP_KEY,
    JSON.stringify({ persistAsked: true, lastExportAt: now - 40 * DAY_MS, remindedAt: now })
  )
  localStorage.setItem(
    PERSONAL_KEY,
    JSON.stringify({
      '1': { favorite: true, updatedAt: now - 50 * DAY_MS },
      '2': { favorite: true, updatedAt: now - DAY_MS },
      '3': { favorite: true, updatedAt: now - DAY_MS },
      '4': { favorite: true, updatedAt: now - DAY_MS },
    })
  )
  await renderPanel()
  expect(text('personal-backup-status')).toBe('Last backup 40 days ago · 3 shows changed since')
})
