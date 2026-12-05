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
  const timer = new AbortController()
  const linked = anySignal(signal, timer.signal)
  let timedOut = false
  const id = setTimeout(() => {
    timedOut = true
    timer.abort(new DOMException('The operation timed out.', 'TimeoutError'))
  }, ms)
  return {
    signal: linked.signal,
    timedOut: () => timedOut,
    clear: () => {
      clearTimeout(id)
      linked.dispose()
    },
  }
}

export interface LinkedSignal {
  signal: AbortSignal
  // Detach from both parents (the operation is done; nothing should keep it alive)
  dispose: () => void
}

// One signal aborted when either `a` or `b` aborts (with that one's reason). Not AbortSignal.any —
// same reasons as timeoutSignal: older engines, and its listeners can't be detached when done.
export function anySignal(a: AbortSignal, b: AbortSignal): LinkedSignal {
  const child = new AbortController()
  const detach = () => {
    a.removeEventListener('abort', fromA)
    b.removeEventListener('abort', fromB)
  }
  function fromA() {
    detach()
    child.abort(a.reason)
  }
  function fromB() {
    detach()
    child.abort(b.reason)
  }
  if (a.aborted) child.abort(a.reason)
  else if (b.aborted) child.abort(b.reason)
  else {
    a.addEventListener('abort', fromA, { once: true })
    b.addEventListener('abort', fromB, { once: true })
  }
  return { signal: child.signal, dispose: detach }
}

// Resolves true after `ms`, or false as soon as `signal` aborts (the wait is cancelled with it)
export function waitUnlessAborted(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve(false)
    const onAbort = () => {
      clearTimeout(id)
      resolve(false)
    }
    const id = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve(true)
    }, ms)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}
