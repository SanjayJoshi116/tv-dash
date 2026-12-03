## 1. Component

- [x] 1.1 `components/GenreTag.tsx`: icon table (`satisfies Partial<Record<TvGenre, …>>`), `<GenreTag genre icon? style?>`; jsdom test: icon present + `aria-hidden` for Drama, none for "Telenovela" / `constructor`, color matches `genreTagColor`

## 2. Call sites

- [x] 2.1 Replace hand-built genre `<Tag>`s in `ShowCard`, `ShowTable`, `ShowDetailPage`, `WatchPicker` with `<GenreTag>`
- [x] 2.2 Check grid card / table at `xs` and `xl` for wrapping; pass `icon={false}` where cramped (note the decision in `Claude_History.md`)

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, targeted e2e (Shows grid + table, Show Detail, Dashboard picker)
- [x] 3.2 `Claude_History.md` (§ Shared Constants; add `GenreTag` to shared components), `IDEAS.md` (remove Constants P3 "Genre icons"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.144 (`package.json` → `npx -y npm@10 install`)
