## Context

Seven open entries in `docs/BUG_BACKLOG.md` (feasibility pass 2026-12-12). Each fix is small and independent; they ship together as 0.4.244. Findings from reading the code:

- **Sidebar:** `AppLayout`'s `Sider` and `SidebarMenu`'s `Menu` use `theme="dark"` on dark themes. antd 5.29 derives the dark Menu's colors from `colorTextLightSolid`: `darkItemColor` = it at 65 % alpha, `darkItemHoverColor` = it. `antdThemeConfig` sets `colorTextLightSolid` to `#000000` when white fails 4.5:1 on the primary, which happens on High Contrast, Dracula, Nord (probe 2026-12-12) and on a Custom dark theme with a pale accent. The selected item draws `darkItemSelectedColor` on `darkItemSelectedBg` (the primary), so it stays readable.
- **Cheat sheet:** rc-dialog 9.6 handles Escape in the wrapper's `onKeyDown`, and moves focus inside only in `onVisibleChanged` (after the open animation). Until then focus is outside, so Escape does nothing.
- **Diagnostics:** every refresh goes through the store's `refresh()` (header button, and the boot's background check at `tvDataStore.ts:565`). On failure, `onRefreshFailed` logs `refresh · failed` and the `refresh()` wrapper logs `refresh · not-applied`.
- **Notes:** `openIdb` gives up after `OPEN_TIMEOUT_MS` (1 s). If `readAllNotes()` returns `null`, the notes load picks the `'local'` backend: notes come only from localStorage (old-format + pending), so notes stored in IndexedDB look empty for that visit. With several Chromium instances and a dev server busy, a 1 s open is plausible. This is the most likely cause of the "notes typed and left at once" one-off. It can't be proven, because the failure wasn't captured, but it is a real weakness either way.

## Goals / Non-Goals

**Goals:**
- Readable sidebar text on every dark theme, with a test that would have caught it.
- Escape closes the cheat sheet at once, with one Escape handler (antd's).
- One diagnostics line per refresh, with its duration.
- Saved notes aren't hidden by a slow IndexedDB open.
- Fewer load-only e2e failures.

**Non-Goals:**
- Raising `OPEN_TIMEOUT_MS` for everything: the CSV cache reads stay fast-failing.
- Changing `colorTextLightSolid` itself: primary buttons still need it.
- e2e retries locally, or a global timeout raise.

## Decisions

1. **Menu tokens in `antdThemeConfig`.** Return `components.Menu` with `darkItemColor` and `darkItemHoverColor` taken from the theme's text (`colorTextBase`, white by default; idle mixed 30 % toward `headerBg`, hover solid). Lift it with `withContrast(…, [theme.headerBg], AA_TEXT_CONTRAST)` if it falls short. Set it for dark themes only, because light Menus already use `colorText`. Cached with the other derived colors. Alternative rejected: `theme="light"` Menu on dark themes, which would bring in light selected / hover backgrounds.
   - Contract test (`themes.test.ts`, or wherever the antd-derived checks live): for every built-in theme, plus a Custom dark theme with a pale accent, the Menu item color (idle + hover, as antd would render it on a dark Menu) is ≥ 4.5:1 on `headerBg`.
2. **Focus the cheat sheet on open.** `ShortcutsHelp` gives the Modal body's wrapper `tabIndex={-1}` (no outline) and a ref. An effect on `open` focuses it with `preventScroll`. rc-dialog's own effect, which saves the element to return focus to, runs first because child effects run before parent effects, so focus restore is unchanged. Escape bubbles to rc-dialog's wrapper handler. Alternative rejected (user choice): a second Escape path in `GlobalShortcuts`.
3. **One refresh log line.** Remove the log from `onRefreshFailed`; it keeps its state change and sets a `refreshFailed` flag (it runs before the shared refresh promise settles). The `refresh()` wrapper resets the flag when it starts a refresh and logs once, when the promise settles: `ok`, `failed` (flag set) or `superseded` (not applied, no failure: a newer load or source choice), always with `ms`. Alternative rejected: the epoch signal, which misses a refresh superseded by a newer load in the same epoch. The flag records an outcome; it is not a staleness check.
4. **Retry the notes read.** The `PersonalProvider` load calls `readAllNotes()` up to 3 times (a null result → try again at once; each attempt is bounded by the 1 s open timeout, so ≤ ~3 s in all). It falls back to `'local'` only after the last one, so the field stays disabled meanwhile, as today. The retry lives in one small helper (in `notesStore.ts`, e.g. `readAllNotesPatiently`), so the `active` checks in the effect stay as they are. Writes aren't retried: a failed note save already reports "Couldn't save your note" and keeps the pending copy.
5. **e2e.**
   - Saved views: the "delete with confirmation" test waits for the Popconfirm to be visible before clicking Delete, and runs under `test.slow()` like its siblings.
   - `fixtures.ts`: the console guard drops messages containing `net::ERR_NETWORK_CHANGED`. That's a host network change, never app-caused; every other error still fails.
   - `e2e/global-setup.ts` (+ `globalSetup` in `playwright.config.ts`): once the web server is up, request each page route and its main module, so Vite compiles them before the workers start. It reads routes from `PAGES` where an import is cheap, otherwise from a short local list of top-level paths. It runs only for the main config, not for `pwa` / `subpath`.

## Risks / Trade-offs

- [The Menu token also styles other dark Menus] → only the sidebar uses a dark Menu; dropdown menus are light-themed popups.
- [Focusing the body moves the screen-reader start point] → antd focuses its own content node after the animation anyway; the dialog's label is unchanged.
- [The notes retry delays the "unavailable" fallback by up to ~2 s] → only when IndexedDB is broken; the field is already disabled until notes load.
- [The notes fix may not be the flake's cause] → the test stays as it is; a recurrence is logged with its trace (`retain-on-failure`).
- [Warm-up adds seconds to every e2e run] → it replaces a cold compile the first tests already pay, usually as timeouts.
