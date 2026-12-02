## 1. Index + filter

- [x] 1.1 `tvIndex.ts`: search text = each field `normalizeText`ed, joined with `\n`
- [x] 1.2 `showFilters.ts`: query through `normalizeText`; blank after normalizing = no search filter
- [x] 1.3 Tests: "pokemon" ↔ "Pokémon" both ways, double spaces, no cross-field match, a suggestion → ≥ 1 result (`suggestions.ts` + `applyFilters` on one fixture)

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`; e2e `shows` / `shows-url` search cases
- [x] 2.2 `Claude_History.md` (Shows search), `IDEAS.md` (remove Utils P1 "Accent-insensitive Shows search"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.106
