## Why

Rating and completion tiers are green / amber / red — the classic deuteranopia trap — and in several themes the three fills are nearly the same lightness (Default Light: `#237804` / `#a05e00` / `#cf1322`, all ≈ 0.14–0.16 relative luminance), so without hue they are one color. 88 of 159 ratings sit in the amber middle tier, so this is most badges. 6 of 13 changes for `IDEAS.md` → Constants; covers P2 "Colorblind-safe tiers".

## What Changes

- Contract test (`themes.test.ts`): in every theme, each pair of tier fills differs by at least 1.4:1 in luminance contrast, so tiers stay distinguishable with no hue at all (covers deuteranopia / protanopia / grayscale).
- Retune the tier fills (and `onFill`s) of every built-in theme that fails, keeping each tier's hue family (green / amber / red) and the existing 3:1-on-background and 4.5:1 badge-text rules.
- Requirement made explicit: a tier color is never the only carrier of a value — every tier-colored element also shows the number (already true; spec + review check).
- `utils/color.ts`: no new math needed (`contrastRatio` covers it); add a small `tierSeparation(theme)` helper in the test fixture only.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `semantic-colors`: adds "Tiers are distinguishable without color vision" and "Tier color never stands alone".

## Impact

- `src/themes.ts` (tier values of failing themes), `src/themes.test.ts`, `src/utils/contrast.fixture.ts` if a helper is added. Custom theme inherits its base's tiers (no change there).
- Visual: tier fills shift in lightness in some themes; screenshots in docs if any.
- Docs: `Claude_History.md` (§ Theme System), `IDEAS.md` (remove Constants P2 "Colorblind-safe tiers"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.139 (`package.json` → `npx -y npm@10 install`)
