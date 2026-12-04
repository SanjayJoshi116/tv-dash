import { errorMessage } from './errorMessage'

// Stale page code after a deploy: the old hashed chunk is gone, so the dynamic import fails.
// Chrome / Firefox / Safari / webpack-style wording.
const CHUNK_ERROR =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk \d+ failed/i

export const isChunkLoadError = (e: unknown): boolean => CHUNK_ERROR.test(errorMessage(e))

// The one sessionStorage key the app uses: when this tab last reloaded itself for a chunk error.
// Per tab and not a saved setting, so resetSettings() doesn't touch it.
export const CHUNK_RELOAD_KEY = 'tvdash-chunk-reload'
export const CHUNK_RELOAD_WINDOW_MS = 30_000

// True (and records `now`) when this tab hasn't auto-reloaded within the window — at most one
// automatic reload per failure, never a loop. Blocked storage → false (show the error instead).
export function shouldAutoReload(
  now: number,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeSessionStorage()
): boolean {
  if (!storage) return false
  try {
    const last = Number(storage.getItem(CHUNK_RELOAD_KEY))
    if (Number.isFinite(last) && last > 0 && now - last >= 0 && now - last < CHUNK_RELOAD_WINDOW_MS)
      return false
    storage.setItem(CHUNK_RELOAD_KEY, String(now))
    return true
  } catch {
    return false
  }
}

function safeSessionStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}
