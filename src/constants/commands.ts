import type { ShortcutKey } from './shortcuts'

// App commands — data only (label, search keywords, the global shortcut that does the same). The
// actions are useAppCommands() (components/GlobalShortcuts.tsx), shared with the key handlers, so
// a command and its shortcut can't do different things. The quick switcher lists them.
interface CommandDef {
  id: string
  label: string
  // Extra words it is found by (matched like the label)
  keywords: string
  shortcut?: ShortcutKey
}

export const COMMANDS = [
  { id: 'nextTheme', label: 'Next theme', keywords: 'color colour dark light', shortcut: 't' },
  { id: 'refresh', label: 'Refresh data', keywords: 'reload update csv' },
  { id: 'openFile', label: 'Open a file…', keywords: 'csv load import local' },
  { id: 'shortcuts', label: 'Keyboard shortcuts', keywords: 'help keys hotkeys', shortcut: '?' },
] as const satisfies readonly CommandDef[]

export type CommandId = (typeof COMMANDS)[number]['id']
