## Why

`themes.ts` holds both the `Theme` / `ThemeDef` / `ThemeName` / `Tier` types and the theme objects. 24 modules import types from it; settings validation and `customTheme.ts` need the types, not the data. `series.ts` / `filters.ts` already live in `src/types/`. 10 of 13 changes for `IDEAS.md` → Types; covers P3 "`Theme` type in `src/types/`".

## What Changes

- New `src/types/theme.ts`: `ThemeDef`, `Tier`, `THEME_NAMES` (the built-in names, `as const`), `ThemeName`, `CUSTOM_THEME`, `Theme`. Import-free.
- `themes.ts` keeps `THEME_DEFS` (now `satisfies Record<ThemeName, ThemeDef>`) and the functions; it re-exports nothing — type importers move to `types/theme`.
- `themes.ts` / `settings.ts` "import-free" rule relaxed to "imports only from import-free modules (`types/theme.ts`)"; `tsconfig.node.json` includes `src/types/theme.ts`.
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- New `src/types/theme.ts`; `src/themes.ts`, `customTheme.ts`, `antdTheme.ts`, `ThemeContext`, settings schema, ~24 type importers, `tsconfig.node.json`, theme boot script build (vite config generates it — must still bundle).
- `CLAUDE.md` Theme rule wording ("must stay import-free" → "may import only `types/theme.ts`").
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P3 "`Theme` type in `src/types/`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.157 (`package.json` → `npx -y npm@10 install`)
