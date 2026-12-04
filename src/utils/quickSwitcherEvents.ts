// "Open the quick switcher" from anywhere (the header button) without lifting its state into the
// shell: GlobalShortcuts owns the dialog and subscribes; AppLayout's button just calls this, so
// opening re-renders only GlobalShortcuts.
type Listener = () => void
const listeners = new Set<Listener>()

export function requestQuickSwitcher(): void {
  listeners.forEach((l) => l())
}

export function onQuickSwitcherRequest(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
