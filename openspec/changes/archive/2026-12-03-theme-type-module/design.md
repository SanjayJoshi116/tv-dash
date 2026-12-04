## Context

`ThemeName = keyof typeof THEME_DEFS` is derived from the data; `CUSTOM_THEME` is a string constant in `themes.ts`. `vite.config.ts` imports `themes.ts` + `settings.ts` to generate the boot script; `tsconfig.node.json` type-checks those files.

## Goals / Non-Goals

**Goals:** type consumers don't import theme data; one place for theme types.
**Non-Goals:** moving theme data or functions; changing `THEME_DEFS` keys.

## Decisions

- **Name list moves with the type:** `THEME_NAMES` (`as const`) in `types/theme.ts` defines `ThemeName`; `THEME_DEFS satisfies Record<ThemeName, ThemeDef>` makes a missing / extra theme a compile error, and the contract test asserts `Object.keys(THEME_DEFS)` equals `THEME_NAMES` in order (the order drives the picker).
- **`CUSTOM_THEME`** (a value) moves too: `types/theme.ts` holds this one constant plus `THEME_NAMES`, both plain data — still import-free.
- **`isThemeName`** stays in `themes.ts` (logic, not type) but reads `THEME_NAMES`.
- **Boot script:** `themes.ts` → `types/theme.ts` is a relative import inside the files vite bundles for the inline script; verify the generated script in `index.html` still contains no module syntax.

## Risks / Trade-offs

- [Rule wording drift: "import-free" was absolute] → CLAUDE.md and the comments in `themes.ts` / `themeBootScript.ts` updated together; lint fence `no-restricted-imports` on `themes.ts` / `settings.ts` allowing only `./types/theme`.
