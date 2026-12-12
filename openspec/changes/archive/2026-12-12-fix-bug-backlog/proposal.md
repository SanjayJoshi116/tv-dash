## Why

The 2026-12-12 feasibility pass left 7 open entries in `docs/BUG_BACKLOG.md`. Three are user-facing app bugs: unreadable sidebar text on three built-in themes, Escape ignored right after opening the cheat sheet, and a double diagnostics line. A fourth e2e entry (notes lost after leaving the page) traced to a real app weakness: a slow IndexedDB open makes saved notes look empty. The other three are e2e reliability problems that cost reruns in every verification. Fixing all of them empties the open list.

## What Changes

- **Sidebar menu text:** unselected (and hovered) sidebar items get readable text on every dark theme. Today antd's dark `Menu` builds its item color from `colorTextLightSolid`, which is black on High Contrast, Dracula, Nord and pale-accent Custom dark themes. A theme contract check guards it.
- **Cheat sheet Escape:** focus moves into the `?` dialog as soon as it opens, so Escape closes it even during the open animation.
- **Copy diagnostics:** a failed header refresh is logged once (`refresh · failed`, with its duration) instead of twice (`failed` + `not-applied`).
- **Notes on a slow storage start:** loading notes retries a timed-out IndexedDB read before falling back to the localStorage mode, so saved notes don't show up empty under load.
- **e2e:** saved-views "delete with confirmation" waits for the confirm popup and runs under `test.slow()`. The console-error guard ignores `net::ERR_NETWORK_CHANGED`. A Playwright global setup warms the dev server (compiles each page) before the first test.
- `docs/BUG_BACKLOG.md`: the 7 entries move to "Fixed in 0.4.244".

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `builtin-themes`: readability also covers the sidebar navigation text (≥ 4.5:1 on the sidebar background, idle and hovered).
- `keyboard-shortcuts`: the cheat sheet closes on Escape from the moment it opens.
- `load-timing`: each data-loading step appears once in the copied diagnostics and the debug log.
- `personal-data`: saved notes are shown even when the browser storage is slow to open.

## Impact

- Code: `src/antdTheme.ts`, `src/themes.test.ts` (or the theme contract test), `src/components/ShortcutsHelp.tsx`, `src/data/tvDataStore.ts`, `src/context/PersonalProvider.tsx` (and possibly `src/utils/notesStore.ts`).
- Tests: `e2e/shows.spec.ts`, `e2e/fixtures.ts`, `playwright.config.ts` + a new `e2e/global-setup.ts`, unit tests next to each fix.
- Docs: `CHANGELOG.md`, `docs/BUG_BACKLOG.md`, version 0.4.244 (`package.json`, lock file, `docs/features.txt` header, `docs/IDEAS.md` "Last updated").
- No new dependency, no setting, no storage key.
