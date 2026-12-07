## Why

"System" follows only the OS dark / light preference. Someone who has asked their OS for more contrast (`prefers-contrast: more`, e.g. Windows contrast themes off but "Increase contrast" on macOS / iOS) still gets Default Dark or Default Light, although the dashboard ships a High Contrast theme (the only one with AAA text) made for exactly that.

## What Changes

- While "System" is selected and the OS asks for more contrast, the active theme is High Contrast, whatever the dark / light preference (High Contrast is the only high-contrast theme, and it is dark)
- Without that OS setting, System behaves as today (Default Dark / Default Light)
- Turning the OS setting on or off switches live, like the dark / light preference
- The first paint (before the app loads) applies the same rule
- The theme picker's System option previews / names what it resolves to now ("System (High Contrast)")
- Named themes, Custom and the `?theme=` override are unaffected

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `theming`: "System theme option", "System theme follows OS changes live" and "First paint matches the theme" include the more-contrast preference (MODIFIED)
- `builtin-themes`: "System option unaffected" now allows High Contrast when the OS asks for more contrast (MODIFIED)

## Impact

- `src/themes.ts` `resolveThemeName` (one more input), `src/customTheme.ts` `themeForPreference`, `src/ThemeContext.tsx` and `src/components/ThemeToggle.tsx` (`useMediaQuery('(prefers-contrast: more)')`), `src/themeBootScript.ts` (the same rule in the inline script)
- Tests: `themes.test.ts`, `themeBootScript.test.ts`, ThemeContext / ThemeToggle tests; e2e `theme.spec.ts` with Playwright's `contrast: 'more'` emulation
