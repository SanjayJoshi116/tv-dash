import type { KeyboardEvent } from 'react'

// Elements with a Space keydown waiting for its keyup. Kept per element, not in the handler's
// closure: a re-render between press and release (new handlers) must not lose it
const spaceArmed = new WeakSet<EventTarget>()

// Enter/Space activation for clickable non-button elements (role="button"), like a native button:
// Enter fires on keydown (a held, auto-repeating Enter fires once); Space fires on keyup, and its
// keydown is default-prevented so the page doesn't scroll. Spread it: `{...activateOnKey(open)}`.
// Moving focus away before releasing Space cancels it (the keyup lands elsewhere).
// A plain left click (no Ctrl / ⌘ / Shift / Alt): a link's own navigation in this tab. A modified
// one opens a new tab or window, so the current page should stay as it is
export const isPlainClick = (e: {
  button: number
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}): boolean => e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey

export const activateOnKey = (
  fn: () => void
): {
  onKeyDown: (e: KeyboardEvent) => void
  onKeyUp: (e: KeyboardEvent) => void
} => ({
  onKeyDown: (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat) fn()
    } else if (e.key === ' ') {
      e.preventDefault()
      spaceArmed.add(e.currentTarget)
    }
  },
  onKeyUp: (e) => {
    if (e.key !== ' ') return
    e.preventDefault()
    if (spaceArmed.delete(e.currentTarget)) fn()
  },
})

// antd Modal `afterOpenChange` handler: focus the element with `id` once the dialog is open. Not
// earlier — `autoFocus` or a child effect runs before rc-dialog records the opener, which then gets
// no focus back on close — and not `autoFocus` anyway (jsx-a11y/no-autofocus).
export const focusOnOpen =
  (id: string) =>
  (open: boolean): void => {
    if (open) document.getElementById(id)?.focus()
  }
