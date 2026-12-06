// A fire-and-forget request from anywhere to whoever owns the action ("open the quick switcher",
// "open a file", "refresh data"): the owner subscribes with `on` (returns the unsubscribe, for an
// effect cleanup), callers call `request`. Synchronous, so a request made in a click keeps its
// user activation (file pickers need one).
export function createSignal(): { request: () => void; on: (listener: () => void) => () => void } {
  const listeners = new Set<() => void>()
  return {
    request: () => listeners.forEach((l) => l()),
    on: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
