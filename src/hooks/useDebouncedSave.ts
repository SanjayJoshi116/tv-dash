import { useEffect, useRef, useState } from 'react'
import { createDebouncer, type Debouncer } from '../utils/debounce'

// Delayed saves that are never lost: whatever is still pending is saved on unmount **and on
// `pagehide`** (closing / reloading the tab never runs an unmount). A plain clearTimeout in cleanup
// would drop the last change — the reason this exists (CLAUDE.md → Debounced saves).

interface KeyedOptions<K> {
  // Called on `pagehide` with the keys still pending, before they are flushed — for work that must
  // finish synchronously during an unload (e.g. a localStorage copy of what IndexedDB may not finish)
  onPageHide?: (keys: K[]) => void
}

// One pending save per key (e.g. per show). `save(key)` reads the latest value itself.
// The latest `save` / `onPageHide` are used (inline callbacks don't reset timers); the returned
// object is stable.
export function useKeyedDebouncedSave<K>(
  save: (key: K) => void,
  delay: number,
  options: KeyedOptions<K> = {}
): Debouncer<K> {
  const saveRef = useRef(save)
  const pageHideRef = useRef(options.onPageHide)
  useEffect(() => {
    saveRef.current = save
    pageHideRef.current = options.onPageHide
  })
  // Created on first use (never during render — its callback reads saveRef); the facade is stable
  const instanceRef = useRef<Debouncer<K> | null>(null)
  const [debouncer] = useState<Debouncer<K>>(() => {
    const get = () =>
      (instanceRef.current ??= createDebouncer<K>((key) => saveRef.current(key), delay))
    return {
      schedule: (key) => get().schedule(key),
      flush: (key) => get().flush(key),
      flushAll: () => get().flushAll(),
      cancel: (key) => get().cancel(key),
      cancelAll: () => get().cancelAll(),
      isPending: (key) => get().isPending(key),
      pendingKeys: () => get().pendingKeys(),
    }
  })

  useEffect(() => {
    const onPageHide = () => {
      const keys = debouncer.pendingKeys()
      if (keys.length) pageHideRef.current?.(keys)
      debouncer.flushAll()
    }
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.removeEventListener('pagehide', onPageHide)
      debouncer.flushAll()
    }
  }, [debouncer])

  return debouncer
}

export interface DebouncedSave<T> {
  // Save `value` after the delay (a newer value replaces a pending one)
  schedule: (value: T) => void
  flush: () => void
  cancel: () => void
  isPending: () => boolean
}

const ONLY = 0

// One pending value: the latest scheduled one is saved after the delay, on unmount or on pagehide
export function useDebouncedSave<T>(save: (value: T) => void, delay: number): DebouncedSave<T> {
  const valueRef = useRef<T | null>(null)
  const debouncer = useKeyedDebouncedSave<typeof ONLY>(() => {
    const value = valueRef.current as T
    valueRef.current = null
    save(value)
  }, delay)
  // Built once in a useState initializer, not useMemo (react-hooks/refs: its callbacks write valueRef)
  const [api] = useState<DebouncedSave<T>>(() => ({
    schedule: (value: T) => {
      valueRef.current = value
      debouncer.schedule(ONLY)
    },
    flush: () => debouncer.flush(ONLY),
    cancel: () => {
      debouncer.cancel(ONLY)
      valueRef.current = null
    },
    isPending: () => debouncer.isPending(ONLY),
  }))
  return api
}
