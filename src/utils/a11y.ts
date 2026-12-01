import type { KeyboardEvent } from 'react'

// Enter/Space activation for clickable non-button elements (role="button")
export const activateOnKey = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() }
}

// antd Modal `afterOpenChange` handler: focus the element with `id` once the dialog is open. Not
// earlier — `autoFocus` or a child effect runs before rc-dialog records the opener, which then gets
// no focus back on close — and not `autoFocus` anyway (jsx-a11y/no-autofocus).
export const focusOnOpen = (id: string) => (open: boolean): void => {
  if (open) document.getElementById(id)?.focus()
}
