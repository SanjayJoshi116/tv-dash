import { useEffect, useRef } from 'react'
import { lookup } from '../utils/lookup'
import { isMac } from '../utils/platform'
import { useShortcutsSuspended } from './useShortcutsSuspended'

export type HotkeyMap = Record<string, (e: KeyboardEvent) => void>

// Second key of a `g x` sequence must follow within this window
export const SEQUENCE_TIMEOUT_MS = 1000

// Text entry / pickers keep every key: input (not checkbox / radio / button-like), textarea,
// select, contenteditable, ARIA combobox / textbox (antd Select's search input)
const NON_TEXT_INPUTS = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'range',
  'color',
  'file',
  'image',
])
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  if (target instanceof HTMLInputElement) return !NON_TEXT_INPUTS.has(target.type)
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true
  return (
    target.closest(
      '[contenteditable]:not([contenteditable="false"]), [role="combobox"], [role="textbox"]'
    ) != null
  )
}

// Global keyboard shortcuts — the one keydown listener for app-wide keys. Keys are `e.key`
// values (layout-aware: `?` / `/` are whatever the keyboard produces; Shift isn't a modifier
// here) or two-key sequences `'g d'`, or `'Mod+<key>'` — exactly the platform modifier (Ctrl, ⌘ on
// macOS) + the key, no Alt / Shift / other modifier. A binding that fires gets preventDefault.
// `Mod+` bindings are the one exception to the rules below: they also fire in typing targets and
// while a dialog holds a shortcut suspension.
// Ignored: typing targets, Ctrl / Meta / Alt, IME composition, auto-repeat — and every other key
// while a dialog holds a shortcut suspension (useSuspendShortcuts), so no caller can forget it.
// The map is read from a ref, so callers can pass an inline object without re-subscribing.
export function useHotkeys(map: HotkeyMap, { enabled = true }: { enabled?: boolean } = {}): void {
  const mapRef = useRef(map)
  useEffect(() => {
    mapRef.current = map
  })
  const suspended = useShortcutsSuspended()
  const suspendedRef = useRef(suspended)
  useEffect(() => {
    suspendedRef.current = suspended
  })

  useEffect(() => {
    if (!enabled) return
    let prefix: { key: string; at: number } | null = null

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.repeat) return
      const mac = isMac()
      const mod = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey
      if (mod && !e.altKey && !e.shiftKey) {
        const handler = lookup(mapRef.current, `Mod+${e.key.toLowerCase()}`)
        if (handler) {
          e.preventDefault()
          prefix = null
          handler(e)
          return
        }
      }
      if (suspendedRef.current || e.ctrlKey || e.metaKey || e.altKey) return
      if (isTypingTarget(e.target)) return
      const bindings = mapRef.current

      if (prefix) {
        const seq = `${prefix.key} ${e.key}`
        const fresh = Date.now() - prefix.at <= SEQUENCE_TIMEOUT_MS
        prefix = null
        const handler = fresh ? lookup(bindings, seq) : undefined
        if (handler) {
          e.preventDefault()
          handler(e)
          return
        }
        // Not a sequence: the key is handled on its own below
      }

      const handler = lookup(bindings, e.key)
      if (handler) {
        e.preventDefault()
        handler(e)
      } else if (Object.keys(bindings).some((k) => k.startsWith(`${e.key} `))) {
        prefix = { key: e.key, at: Date.now() }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled])
}
