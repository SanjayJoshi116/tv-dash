## Context

`themes.ts` must stay import-free (boot script). `cardStyle` lives in `constants/layout.ts` after the split; `Theme` type is already imported there as a type.

## Goals / Non-Goals

**Goals:** card look owned by the theme; call sites pass `theme`.
**Non-Goals:** user-editable shadow in the Custom theme panel; changing antd's own `boxShadow` tokens.

## Decisions

- **Shape:** `card: { radius: number; shadow: string }` on `Theme` (both, since radius is "card look" too and a theme like a flat/high-contrast one may want 4). Values are literal CSS strings in `themes.ts` (rgba literals are fine; the "never append alpha digits" rule is about deriving colors — none derived here).
- **Defaults:** dark themes `0 6px 20px rgba(0,0,0,0.35)`, light `0 4px 16px rgba(30,30,63,0.08)`, radius 10 (today's values). Dracula `0 6px 20px rgba(25,15,45,0.55)`; Nord `0 6px 20px rgba(20,28,40,0.40)`; others keep their mode's default.
- **Helpers stay** (`cardStyle(theme)`, `cardShadow(theme)`) for the spread pattern and one place to add e.g. a border later. Signature change is compile-checked at every caller.
- **Custom theme:** `customTheme.ts` copies the base theme's `card` like its tiers / star.
- **Boot script:** unaffected (it sets background / color-scheme only).

## Risks / Trade-offs

- [Tinted shadows look muddy] → only two themes tinted; eyeball both.
