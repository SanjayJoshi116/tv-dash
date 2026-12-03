## Why

Genre tags are told apart by color and text only; after `tv-genre-colors` rare genres share colors, and colorblind users lose the color channel. A small icon per common genre makes tags scannable. 11 of 13 changes for `IDEAS.md` → Constants; covers P3 "Genre icons" (the idea's "quick-switcher rows" part is moot: the switcher has no genre group).

## What Changes

- New `components/GenreTag.tsx`: `<GenreTag genre>` = antd `Tag` with `genreTagColor` + an optional icon for known TV genres (table `satisfies Partial<Record<TvGenre, ComponentType>>`; unknown → text only). Icon `aria-hidden`.
- ShowCard, ShowTable, Show Detail and the watch picker render `<GenreTag>` instead of four hand-built `<Tag>`s (also unifies their `fontSize` / margin).
- Dense spots (grid card, table) can pass `icon={false}` if review finds them cramped; default on.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `genre-display`: adds "Genre tags carry an icon" (capability created by `tv-genre-colors`).

## Impact

- New `src/components/GenreTag.tsx` (+ jsdom test); `ShowCard.tsx`, `ShowTable.tsx`, `ShowDetailPage.tsx`, `pages/dashboard/WatchPicker.tsx`. `constants/colors.ts` stays React-free.
- Docs: `Claude_History.md` (§ Shared Constants; shared components list), `IDEAS.md` (remove Constants P3 "Genre icons"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.144 (`package.json` → `npx -y npm@10 install`)
