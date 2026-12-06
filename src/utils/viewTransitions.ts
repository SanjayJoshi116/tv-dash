// Page transitions (React Router's `viewTransition`, utils/posterMorph.ts) are skipped whenever a
// newer navigation starts before they end — a quick second Back, a click during the cross-fade:
// React Router calls skipTransition(), and the transition's `ready` promise rejects with an
// AbortError. Nothing awaits `ready` (React Router uses `finished`), so that rejection went
// unhandled and logged "Uncaught (in promise) AbortError: Transition was skipped" on every
// interrupted navigation. A skipped transition is expected here: this marks `ready` as handled,
// once, for every caller. Installed by main.tsx; a no-op without View Transitions.
type StartViewTransition = (update?: () => unknown) => { ready: Promise<unknown> }

export function handleSkippedViewTransitions(doc: Document = document): void {
  const d = doc as Document & { startViewTransition?: StartViewTransition }
  const original = d.startViewTransition?.bind(doc)
  if (!original) return
  d.startViewTransition = (update) => {
    const transition = original(update)
    transition.ready.catch(() => {})
    return transition
  }
}
