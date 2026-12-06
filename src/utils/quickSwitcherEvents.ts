// "Open the quick switcher" from anywhere (the header button) without lifting its state into the
// shell: GlobalShortcuts owns the dialog and subscribes; AppLayout's button just calls this, so
// opening re-renders only GlobalShortcuts.
import { createSignal } from './signal'

const quickSwitcher = createSignal()
export const requestQuickSwitcher = quickSwitcher.request
export const onQuickSwitcherRequest = quickSwitcher.on
