## Context

`SHORTCUTS` (`constants/shortcuts.ts`) is the global list, `GlobalShortcuts` maps it as `Record<ShortcutKey, handler>` (a missing handler fails to compile), `ShortcutsHelp` renders `SHORTCUTS` + `PAGE_SHORTCUTS`. Sidebar items come from `NAV_ITEMS` in `AppLayout`.

## Goals / Non-Goals

**Goals:** a new nav page = one row incl. its key; cheat sheet, handlers and hints can't drift.

**Non-Goals:** user-remappable keys; keys for non-nav pages (Show Detail has no go-to key).

## Decisions

1. **`nav.keys` in the row; `NAV_SHORTCUTS` derived** in `constants/shortcuts.ts` (`NAV_PAGES.map(p => ({ keys: p.nav.keys, label: `Go to ${p.nav.label}`, to: p.path }))`). `shortcuts.ts` may import `routes/pages` (no cycle: `pages.ts` imports skeletons/icons only). Handlers: `Object.fromEntries(NAV_SHORTCUTS.map(s => [s.keys, () => go(s.to)]))` merged with the typed `Record<ShortcutKey, …>` of the rest. Alternative — keep the keys in `SHORTCUTS` and point them at a page: rejected, the label and target would still be written twice.
2. **Cheat-sheet order:** the global group lists `Mod+k`, then the nav shortcuts in table order, then the rest — today's order. `SHORTCUTS` entries get `group: 'before-nav' | 'after-nav'`, and `ShortcutsHelp` builds `[...before, ...NAV_SHORTCUTS, ...after]`. Alternative — render `SHORTCUTS[0]`, nav, rest: rejected, index-fragile.
3. **Collision check: a unit test**, not a type. `shortcuts.test.ts` asserts every key string (global, nav, page) is unique and every `g x` second key is one printable character. A `NoDup<…>` type over the unions works but reads badly in errors.
4. **`PAGE_SHORTCUTS: Partial<Record<PageKey, { items }>>`**; the group title is the row's static name. Every row gets one: nav rows use `nav.label`, Show Detail gets `label: 'Show Detail'` (its `title` function can't serve, it needs data). The quick switcher reuses the same name. The cheat sheet shows "<label> page".
5. **Hint rendering:** sidebar item label = `<span>{label}</span><Text type="secondary" aria-hidden>…</Text>` plus `aria-keyshortcuts="g s"` on the link (the accessible way to expose a shortcut); keys formatted with the existing `formatKeys` / the help's key split. Tooltip (collapsed) gets the same pair. Inline styles + `FONT.caption`.

## Risks / Trade-offs

- [antd Menu item labels are truncated when narrow] → the hint is a second flex child with `flexShrink: 0`; the label ellipsizes first.
- [`aria-keyshortcuts` is two keys in sequence, which the attribute can't express exactly] → use the space-separated form (it denotes alternatives in the spec); acceptable, screen readers read it as a hint. Documented in `Claude_History.md`.
