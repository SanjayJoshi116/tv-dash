## 1. Modifier shortcuts

- [x] 1.1 `utils/platform.ts`: `isMac()`, `formatKeys(keys)` + tests
- [x] 1.2 `useHotkeys`: `Mod+<key>` bindings (exact platform modifier, works in typing targets, `preventDefault`); tests (Ctrl+K on Windows / ⌘K on Mac, Ctrl+Shift+K / Alt ignored, other keys still ignored with modifiers, in an input)
- [x] 1.3 `SHORTCUTS`: `{ keys: 'Mod+k', label: 'Quick switcher' }`; `ShortcutsHelp` renders via `formatKeys`

## 2. Suggestions

- [x] 2.1 `utils/suggestions.ts`: `buildSuggestionIndex(data)`, `suggest(index, text, opts)` + tests (accents, case, word-prefix first, per-group limit, dedupe, blank → recent shows, `constructor` / `toString` names)

## 3. Quick switcher

- [x] 3.1 `QuickSwitcher.tsx` (Modal, combobox input `#quick-switcher-input`, grouped listbox, arrows / Enter, Search all row, navigation + close, `useSuspendShortcuts`)
- [x] 3.2 `GlobalShortcuts`: owns open state, `Mod+k` handler, open request event; `AppLayout` header Search button (`#quick-switcher-button`, hint from `md`)

## 4. FilterBar suggestions

- [x] 4.1 `FilterBar`: `AutoComplete` around the search input (≥ 2 chars, grouped options, select → search text, `id` / `name` / `flushSync` kept)

## 5. Tests

- [x] 5.1 e2e `shortcuts.spec.ts`: Ctrl+K from Dashboard and from inside the Shows search field opens the switcher with focus in it; `g s` inert while open; Escape → focus back; cheat sheet lists "Ctrl K" (Playwright default platform)
- [x] 5.2 e2e new `quick-switcher.spec.ts`: empty → recent shows; "alp" → Alpha → Enter → `/shows/<id>`; actor → `/shows?q=<actor>`; "Search all" → `?q=`; header button opens it; 375px usable; hostile `TEST_CSV` keyword not rendered as markup
- [x] 5.3 e2e `shows.spec.ts` / `shows-url.spec.ts`: suggestion pick fills search + filters; typing still one history step and no snap-back

## 6. Verify & docs

- [x] 6.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 6.2 `CLAUDE.md` (Keyboard shortcuts: `Mod+` syntax + the typing exception; quick switcher; form-field ids; Tests), `IDEAS.md` (two ideas → Completed), `CHANGELOG.md`, `features.txt`, README shortcuts, version 0.4.61
