import Papa from 'papaparse'
import type { MessageInstance } from 'antd/es/message/interface'
import type { OpenFileResult } from '../context/useTvDataContext'
import { showCount } from './derive'
import { createSignal } from './signal'

// "Open a CSV file" from anywhere (the not-found error screen) without threading a prop through every
// page: DataSourceButton owns the file input and subscribes; callers just call this. Must be called
// synchronously from a click — browsers only open a file picker inside a user activation.
const openFile = createSignal()
export const requestOpenFile = openFile.request
export const onOpenFileRequest = openFile.on

// "Refresh data" from anywhere (the quick switcher's command): RefreshDataButton subscribes and
// runs its own click path, so the outcome toast is the button's
const refresh = createSignal()
export const requestRefresh = refresh.request
export const onRefreshRequest = refresh.on

// The File System Access picker (Chromium): a handle lets the dashboard follow the file on disk
export const canFollowFiles = (): boolean =>
  typeof window !== 'undefined' && typeof window.showOpenFilePicker === 'function'

// Windows reports .csv as application/vnd.ms-excel; some systems give no type at all
const CSV_TYPES = ['text/csv', 'application/vnd.ms-excel']
export const isCsvFile = (file: { name: string; type: string }) =>
  /\.csv$/i.test(file.name) || CSV_TYPES.includes(file.type)

// CSV text pasted (or dropped) instead of a file: opened as a file of that name — the same parser,
// size limit, remembering and rules; no handle, so never followed
export const PASTED_CSV_NAME = 'Pasted CSV'
const pastedCsvFile = (text: string): File =>
  new File([text], PASTED_CSV_NAME, { type: 'text/csv' })

// A spreadsheet's copy is tab-separated (the parser reads commas only): a first line with a tab and
// no comma is read as TSV and written back as CSV — the same cells, quoted where needed. Anything
// else is returned as it is
export function tsvToCsv(text: string): string {
  const end = text.search(/\r?\n/)
  const first = end === -1 ? text : text.slice(0, end)
  if (!first.includes('\t') || first.includes(',')) return text
  const { data } = Papa.parse<string[]>(text, { delimiter: '\t', skipEmptyLines: true })
  return Papa.unparse(data)
}

// What a paste / drop carries, as one file to open: its first CSV file (any file if none looks like
// one — openFile says why it can't be used), else its text; null when it carries neither
export function csvFromTransfer(data: DataTransfer | null): File | null {
  if (!data) return null
  const files = Array.from(data.files)
  const file = files.find(isCsvFile) ?? files[0]
  if (file) return file
  const text = data.getData('text/plain')
  return text.trim() ? pastedCsvFile(tsvToCsv(text)) : null
}

// The outcome of opening a file, as a toast (Data panel picker and window drop)
export function announceOpen(api: MessageInstance, res: OpenFileResult): void {
  switch (res.status) {
    case 'opened': {
      const shows = showCount(res.shows)
      if (res.remembered) api.success(`Loaded ${res.name} · ${shows}`)
      else api.warning(`Loaded ${res.name} · ${shows} — it couldn't be saved for your next visit`)
      return
    }
    case 'failed':
      api.error(`Couldn't use ${res.name}: ${res.reason}`)
      return
    case 'superseded':
      // Overtaken by the user's newer choice: nothing failed, so nothing to say
      return
    case 'held':
      // A re-read waiting for confirmation: the shell's notice asks (never a user's own open)
      return
    default: {
      const unknown: never = res
      return unknown
    }
  }
}
