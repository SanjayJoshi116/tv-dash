import type { MessageInstance } from 'antd/es/message/interface'
import type { OpenFileResult } from '../context/useTvDataContext'
import { showCount } from './derive'

// "Open a CSV file" from anywhere (the not-found error screen) without threading a prop through every
// page: DataSourceButton owns the file input and subscribes; callers just call this. Must be called
// synchronously from a click — browsers only open a file picker inside a user activation.
type Listener = () => void
const listeners = new Set<Listener>()

export function requestOpenFile(): void {
  listeners.forEach(l => l())
}

export function onOpenFileRequest(listener: Listener): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

// The File System Access picker (Chromium): a handle lets the dashboard follow the file on disk
export const canFollowFiles = (): boolean => typeof window !== 'undefined' && typeof window.showOpenFilePicker === 'function'

// "2.3 MB" / "840 KB" — the Data panel's file size
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

// Windows reports .csv as application/vnd.ms-excel; some systems give no type at all
const CSV_TYPES = ['text/csv', 'application/vnd.ms-excel']
export const isCsvFile = (file: { name: string; type: string }) =>
  /\.csv$/i.test(file.name) || CSV_TYPES.includes(file.type)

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
    default: {
      const unknown: never = res
      return unknown
    }
  }
}
