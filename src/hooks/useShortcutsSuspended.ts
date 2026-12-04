import { useEffect, useSyncExternalStore } from 'react'

// App-wide + page-scoped shortcuts are off while any dialog that owns the keyboard is open (the `?`
// cheat sheet, the watch picker). A counter, not a flag: two dialogs can overlap, and each one
// only releases its own hold. A module store (not a context), so a dialog opening re-renders only
// the shortcut hooks that read it, not the shell.
let holds = 0
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

// Take a hold; the returned release is idempotent (StrictMode re-runs effects)
export function suspendShortcuts(): () => void {
  holds++
  if (holds === 1) notify()
  let released = false
  return () => {
    if (released) return
    released = true
    holds--
    if (holds === 0) notify()
  }
}

export function subscribeShortcutsSuspended(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getShortcutsSuspended = () => holds > 0

export function useShortcutsSuspended(): boolean {
  return useSyncExternalStore(
    subscribeShortcutsSuspended,
    getShortcutsSuspended,
    getShortcutsSuspended
  )
}

// Hold a suspension while `active` (a dialog's `open`), released on close / unmount
export function useSuspendShortcuts(active: boolean): void {
  useEffect(() => (active ? suspendShortcuts() : undefined), [active])
}
