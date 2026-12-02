import { HttpError } from './dataError'

// Waits before the 2nd and 3rd attempt of the site CSV's full load (no jitter: one client per user)
export const RETRY_DELAYS_MS = [1000, 3000] as const

// A failure worth another attempt: the request couldn't be made (a fetch TypeError) or the server
// answered 5xx. Not found / other 4xx / a web page / a file that can't be read fail at once, and so
// does a timeout — the user has already waited the full timeout once.
export function isTransient(err: unknown, timedOut: boolean): boolean {
  if (timedOut) return false
  if (err instanceof HttpError) return err.status >= 500
  // The parse stage throws its own error class; only the request itself is retried
  return err instanceof TypeError
}

export interface TimeoutSignal {
  signal: AbortSignal
  // Whether the abort (if any) came from the timeout, not from the parent signal
  timedOut: () => boolean
  // Stop the timer (the download is done; the parse isn't timed)
  clear: () => void
}

// `signal` + a timeout as one signal: a child controller aborted by the parent or by setTimeout.
// (Not AbortSignal.timeout / .any — a native timeout can't be cleared once the download is done, and
// fake timers don't drive it; this works on every supported browser.)
export function timeoutSignal(signal: AbortSignal, ms: number): TimeoutSignal {
  const child = new AbortController()
  let timedOut = false
  const onAbort = () => child.abort(signal.reason)
  if (signal.aborted) child.abort(signal.reason)
  else signal.addEventListener('abort', onAbort, { once: true })
  const id = setTimeout(() => {
    timedOut = true
    child.abort(new DOMException('The operation timed out.', 'TimeoutError'))
  }, ms)
  return {
    signal: child.signal,
    timedOut: () => timedOut,
    clear: () => {
      clearTimeout(id)
      signal.removeEventListener('abort', onAbort)
    },
  }
}
