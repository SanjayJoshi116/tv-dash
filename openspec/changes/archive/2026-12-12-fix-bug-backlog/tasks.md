## 1. Sidebar menu text on dark themes

- [x] 1.1 `antdThemeConfig`: on dark themes, return `components.Menu` `darkItemColor` / `darkItemHoverColor` from the theme's text (`colorTextBase`, idle mixed 30 % toward `headerBg`), lifted to ≥ 4.5:1 on `headerBg` (cached with the other derived colors)
- [x] 1.2 Contract test: every built-in theme + a pale-accent Custom dark theme has sidebar item text (idle + hover) ≥ 4.5:1 on `headerBg`; it fails on the old config
- [x] 1.3 Browser check: High Contrast, Dracula and Nord sidebars readable (e2e `theme.spec`, idle + hovered)

## 2. Cheat sheet Escape

- [x] 2.1 `ShortcutsHelp`: focus the dialog body (ref, `tabIndex={-1}`, no outline) in an effect when `open` turns true
- [x] 2.2 e2e `shortcuts.spec`: `?` then Escape at once (no wait for focus) closes the sheet and restores focus; the existing test keeps passing

## 3. Diagnostics: one line per refresh

- [x] 3.1 `tvDataStore`: drop the log from `onRefreshFailed`; the `refresh()` wrapper logs `ok` / `failed` / `superseded` with `ms` (a flag set by `onRefreshFailed`)
- [x] 3.2 Store test: a failed refresh leaves exactly one `refresh` step (`failed`, with `ms`); a successful one leaves `ok`

## 4. Notes on a slow storage start

- [x] 4.1 `notesStore`: a helper that tries `readAllNotes()` up to 3 times before returning `null`
- [x] 4.2 `PersonalProvider` load uses it (fallback to `'local'` only after the last attempt)
- [x] 4.3 Tests (`notesStore.test.ts`): a first open that never answers → the stored notes are read on the second attempt; the retry stops at the first answer and returns null only after every attempt (provider tests unchanged, still green)

## 5. e2e reliability

- [x] 5.1 `shows.spec` saved views "delete with confirmation": wait for the Popconfirm, `test.slow()`
- [x] 5.2 `fixtures.ts`: the console guard ignores `net::ERR_NETWORK_CHANGED` only
- [x] 5.3 `e2e/global-setup.ts` + `globalSetup` in `playwright.config.ts`: warm the dev server's page routes before the first test (main config only)
- [x] 5.4 Targeted e2e run: `shortcuts`, `shows`, `personal`, `theme`, `custom-theme`, `cross-navigation`, `dashboard`

## 6. Ship 0.4.244

- [x] 6.1 `package.json` → 0.4.244, `npx -y npm@11 install`
- [x] 6.2 `CHANGELOG.md` entry with the verification; `docs/features.txt` header; `docs/IDEAS.md` "Last updated"
- [x] 6.3 `docs/BUG_BACKLOG.md`: the 7 entries → "Fixed in 0.4.244", open list empty, "Last updated"
- [x] 6.4 `docs/Claude_History.md`: the Menu-token cause, the notes read retry
