## Context

`resolveThemeName(pref, prefersDark)` (`themes.ts`, imports only `types/theme`) maps System to `SYSTEM_DARK` / `SYSTEM_LIGHT`. `themeForPreference(pref, prefersDark, custom)` (`customTheme.ts`) builds the theme; `ThemeContext` and `ThemeToggle` (option previews) call it with `useMediaQuery('(prefers-color-scheme: dark)')`. The boot script (`themeBootScript.ts`) inlines a minified copy of the System rule with `matchMedia('(prefers-color-scheme: dark)')`, its constants taken from `resolveThemeName`, and `themeBootScript.test.ts` checks it against the TypeScript rule. High Contrast is dark (`isDark: true`).

## Goals / Non-Goals

**Goals:** one rule, applied the same way by the app and the boot script, tested to agree.

**Non-Goals:** `forced-colors: active` (Windows contrast themes override page colors themselves); `prefers-contrast: less`; a light high-contrast theme; changing Custom or named themes.

## Decisions

- **Inputs as an object:** `resolveThemeName(pref, { dark, moreContrast })` and `themeForPreference(pref, { dark, moreContrast }, custom)` (vs a third boolean) so call sites read clearly; `moreContrast` wins over `dark` for System. A `SYSTEM_MORE_CONTRAST: ThemeName = 'High Contrast'` constant beside `SYSTEM_DARK` / `SYSTEM_LIGHT`.
- **High Contrast regardless of light preference:** the OS asked for contrast explicitly; the only theme meeting it is dark. Alternative (more contrast only with dark) rejected: a light-mode user asking for contrast would get nothing.
- **Media queries:** `ThemeContext` and `ThemeToggle` add `useMediaQuery('(prefers-contrast: more)')` (live updates come with the hook). The boot script adds `matchMedia('(prefers-contrast: more)').matches` in the same `try`, checked first, constant from `resolveThemeName(SYSTEM_THEME, { dark: false, moreContrast: true })`.
- **Picker label:** the System option already previews what it resolves to; its name / preview passes the new input, giving "System (High Contrast)".

## Risks / Trade-offs

- [A user with "increase contrast" on who prefers a light page gets a dark theme] → they can pick Default Light explicitly; System is the "follow my OS" choice.
- [Boot script and app drift] → `themeBootScript.test.ts` evaluates the script with stubbed `matchMedia` for all four dark × contrast combinations against `resolveThemeName`.
