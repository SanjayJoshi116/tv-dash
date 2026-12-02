import { useCallback, useRef, useSyncExternalStore } from 'react'

export interface ExternalStore<S> {
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => S
}

// A slice of an external store: the component re-renders only when `isEqual` says the selected value
// changed (a selector may build a fresh object every time — the last result is reused while equal).
// Pass a stable `select` (useCallback) — a new selector is re-run, which is correct but not free.
// No extra dependency (use-sync-external-store/with-selector) for these few lines.
export function useStoreSelector<S, R>(
  store: ExternalStore<S>,
  select: (snapshot: S) => R,
  isEqual: (a: R, b: R) => boolean = Object.is,
): R {
  // The last (snapshot, selector) → selection, so getSnapshot returns the same value while nothing
  // relevant changed (useSyncExternalStore requires a stable result)
  const memo = useRef<{ snapshot: S; select: (s: S) => R; selection: R } | null>(null)

  const getSelection = useCallback(() => {
    const snapshot = store.getSnapshot()
    const last = memo.current
    if (last && Object.is(last.snapshot, snapshot) && last.select === select) return last.selection
    const selection = select(snapshot)
    const kept = last && isEqual(last.selection, selection) ? last.selection : selection
    memo.current = { snapshot, select, selection: kept }
    return kept
  }, [store, select, isEqual])

  return useSyncExternalStore(store.subscribe, getSelection, getSelection)
}
