// Watching a followed file for changes where the browser can (FileSystemObserver — Chromium,
// feature-detected; not in lib.dom yet, so its few members are typed here). Everywhere else the
// store keeps re-reading on tab return.
import { createDebouncer } from './debounce'

interface FileSystemChangeRecord {
  type: 'appeared' | 'disappeared' | 'errored' | 'modified' | 'moved' | 'unknown'
}
interface FileSystemObserverLike {
  observe: (handle: FileSystemFileHandle) => Promise<void>
  disconnect: () => void
}
type FileSystemObserverCtor = new (
  callback: (records: FileSystemChangeRecord[], observer: FileSystemObserverLike) => void
) => FileSystemObserverLike

const observerCtor = (): FileSystemObserverCtor | undefined =>
  (globalThis as { FileSystemObserver?: FileSystemObserverCtor }).FileSystemObserver

export const canObserveFiles = (): boolean => typeof observerCtor() === 'function'

// Observe `handle`; `onChange` runs (debounced by `debounceMs`: a save is often several events) for
// every change record, until the returned stop() is called. Null where the browser can't observe
// files. A failed observe() (no permission, gone) stops quietly — the tab-return re-read remains.
export function observeFile(
  handle: FileSystemFileHandle,
  onChange: () => void,
  debounceMs: number
): (() => void) | null {
  const Ctor = observerCtor()
  if (typeof Ctor !== 'function') return null
  let stopped = false
  // One key: every record reschedules the same pending run
  const debounced = createDebouncer(() => {
    if (!stopped) onChange()
  }, debounceMs)
  let observer: FileSystemObserverLike
  try {
    observer = new Ctor(() => {
      if (!stopped) debounced.schedule('change')
    })
  } catch {
    return null
  }
  const stop = () => {
    if (stopped) return
    stopped = true
    debounced.cancelAll()
    observer.disconnect()
  }
  observer.observe(handle).catch(stop)
  return stop
}
