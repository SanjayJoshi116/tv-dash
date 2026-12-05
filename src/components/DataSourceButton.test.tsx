// @vitest-environment jsdom
import { it, expect, vi, afterEach, beforeEach } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DataSourceButton } from './DataSourceButton'
import { PersonalProvider } from '../context/PersonalProvider'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'
import type { DataSource, OpenFileResult } from '../context/useTvDataContext'
import type { RecentFile } from '../utils/csvCache'

beforeEach(() => {
  localStorage.clear()
  stubMatchMedia()
})
afterEach(cleanup)

const CSV_TEXT = 'TV ID,Name\n1,Alpha'

// A paste event carrying `text` (jsdom has no ClipboardEvent with data)
function paste(target: EventTarget, text: string) {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: { files: [], getData: (type: string) => (type === 'text/plain' ? text : '') },
  })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

const MINE: DataSource = { kind: 'local', phase: 'ready', name: 'mine.csv', size: 10, openedAt: 1 }

function renderButton(
  extra: {
    source?: DataSource
    recentFiles?: RecentFile[]
    openRecent?: (id: number) => Promise<OpenFileResult>
    confirmForget?: () => void
    undoSwitch?: () => void
    diagnostics?: () => string
  } = {}
) {
  const openFile = vi.fn((file: File): Promise<OpenFileResult> =>
    Promise.resolve({ status: 'opened', name: file.name, shows: 1, remembered: true })
  )
  render(
    <PersonalProvider>
      <DataSourceButton
        source={{ kind: 'site', phase: 'fresh' }}
        {...extra}
        opening={false}
        openFile={openFile}
        switchToSiteData={vi.fn()}
        refreshLocal={() => Promise.resolve({ kind: 'skipped' })}
        reconnect={() => Promise.resolve({ kind: 'skipped' })}
      />
    </PersonalProvider>
  )
  return openFile
}

it('pasting CSV text while the panel is open opens it as "Pasted CSV"', async () => {
  const openFile = renderButton()
  fireEvent.click(screen.getByRole('button', { name: 'Data' }))
  await screen.findByText(/you can also paste CSV text/)
  const event = paste(document.body, CSV_TEXT)
  expect(event.defaultPrevented).toBe(true)
  await waitFor(() => expect(openFile).toHaveBeenCalledOnce())
  const file = openFile.mock.calls[0]?.[0]
  // (jsdom's File can't be read back here: name, type and size say it's that text)
  expect(file).toMatchObject({ name: 'Pasted CSV', type: 'text/csv', size: CSV_TEXT.length })
  await screen.findByText('Loaded Pasted CSV · 1 show')
})

it('a paste with the panel closed, or into a text field, is left alone', async () => {
  const openFile = renderButton()
  expect(paste(document.body, CSV_TEXT).defaultPrevented).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Data' }))
  await screen.findByText(/you can also paste CSV text/)
  const field = document.createElement('input')
  document.body.append(field)
  expect(paste(field, CSV_TEXT).defaultPrevented).toBe(false)
  field.remove()
  expect(openFile).not.toHaveBeenCalled()
})

it(`"Use the site's data" offers Undo; Undo calls undoSwitch`, async () => {
  const undoSwitch = vi.fn()
  const confirmForget = vi.fn()
  renderButton({ source: MINE, undoSwitch, confirmForget })
  fireEvent.click(screen.getByRole('button', { name: 'Data: local file in use' }))
  fireEvent.click(await screen.findByRole('button', { name: /Use the site's data/ }))
  await screen.findByText(/mine\.csv will be forgotten/)
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(undoSwitch).toHaveBeenCalledOnce()
})

it('the Recent list (without the file in use) reopens a file in one click', async () => {
  const openRecent = vi.fn((): Promise<OpenFileResult> =>
    Promise.resolve({ status: 'opened', name: 'old.csv', shows: 4, remembered: true })
  )
  renderButton({
    source: MINE,
    openRecent,
    recentFiles: [
      { id: 1, name: 'mine.csv', size: 10, openedAt: 1, followable: false },
      { id: 2, name: 'old.csv', size: 2048, openedAt: 0, followable: true },
    ],
  })
  fireEvent.click(screen.getByRole('button', { name: 'Data: local file in use' }))
  await screen.findByText('Recent')
  expect(screen.queryByRole('button', { name: 'Open mine.csv again' })).toBeNull()
  expect(screen.getByText(/· 2 KB · .* · followed/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Open old.csv again' }))
  expect(openRecent).toHaveBeenCalledWith(2)
  await screen.findByText('Loaded old.csv · 4 shows')
})

it("Copy diagnostics puts the store's diagnostics text on the clipboard and confirms", async () => {
  const writeText = vi.fn((_text: string) => Promise.resolve())
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  const TEXT = 'TV Dashboard 1.2.3\nSource: site/fresh'
  const diagnostics = vi.fn(() => TEXT)
  renderButton({ diagnostics })
  fireEvent.click(screen.getByRole('button', { name: 'Data' }))
  fireEvent.click(await screen.findByRole('button', { name: /Copy diagnostics/ }))
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(TEXT))
  await screen.findByText('Copied')
})
