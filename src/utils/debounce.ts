// A keyed debouncer: one pending run per key, rescheduled on every schedule(key). It stores keys,
// not values — `run(key)` reads whatever is latest at the time it runs (the caller owns the value).
// Pure (timers injectable), so the timing rules are tested without React; the hooks in
// hooks/useDebouncedSave.ts add unmount / pagehide flushing.

export interface Timers {
  set: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>
  clear: (id: ReturnType<typeof setTimeout>) => void
}

const DEFAULT_TIMERS: Timers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id),
}

export interface Debouncer<K> {
  // Run `key` after `delay`, replacing a pending run of the same key
  schedule: (key: K) => void
  // Run `key` now if it's pending (no-op otherwise)
  flush: (key: K) => void
  // Run every pending key now
  flushAll: () => void
  // Drop a pending run without running it
  cancel: (key: K) => void
  cancelAll: () => void
  isPending: (key: K) => boolean
  pendingKeys: () => K[]
}

export function createDebouncer<K>(
  run: (key: K) => void,
  delay: number,
  timers: Timers = DEFAULT_TIMERS
): Debouncer<K> {
  const pending = new Map<K, ReturnType<typeof setTimeout>>()
  const cancel = (key: K) => {
    const id = pending.get(key)
    if (id === undefined) return
    timers.clear(id)
    pending.delete(key)
  }
  // Removed from `pending` before running, so `run` sees the key as no longer pending
  const runNow = (key: K) => {
    cancel(key)
    run(key)
  }
  return {
    schedule: (key) => {
      cancel(key)
      pending.set(
        key,
        timers.set(() => {
          pending.delete(key)
          run(key)
        }, delay)
      )
    },
    flush: (key) => {
      if (pending.has(key)) runNow(key)
    },
    flushAll: () => {
      for (const key of [...pending.keys()]) runNow(key)
    },
    cancel,
    cancelAll: () => {
      for (const key of [...pending.keys()]) cancel(key)
    },
    isPending: (key) => pending.has(key),
    pendingKeys: () => [...pending.keys()],
  }
}
