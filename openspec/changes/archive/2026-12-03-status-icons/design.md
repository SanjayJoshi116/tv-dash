## Context

`constants/colors.ts` is imported by `utils/showFilters.ts`, `utils/filterPresets.ts` — keep it free of React / antd icons. Status tags today: ShowCard (hover preview), ShowTable, ShowDetailPage; status bars in `SidebarTabs`; donut + legend in `ChartsSection`.

## Goals / Non-Goals

**Goals:** one status tag component; icon + explanation for known statuses; a non-color channel.
**Non-Goals:** icons in filter selects; changing status text (`status-labels` owns wording).

## Decisions

- **Split data from React:** `description` (text) joins `STATUSES` in `colors.ts`; the icon table lives in `components/StatusTag.tsx` as `const STATUS_ICONS = { … } satisfies Record<KnownStatus, ComponentType>` (a new status fails to compile in both places). Rejected: icons in `STATUSES` — would drag `@ant-design/icons` into utils' import graph.
- **`<StatusTag status={string} />`** (props-only, no context): `statusTagColor`, icon via `lookup()`, text = `statusLabel`, wrapped in antd `Tooltip` with `description` when known. Tooltip trigger must be focusable for keyboard users only where the tag is not inside a link; inside a `ShowLink` (cards) the description goes in `title` on the tag instead (no nested interactive). Icon `aria-hidden`.
- **Legend / bars:** a `statusIcon(status)` export from the same file returns the icon element or `null`; `SidebarTabs` / `ChartsSection` legend formatter prepend it.
- Icon choices per proposal; tuned in review if one reads wrong at 12px.

## Risks / Trade-offs

- [Tooltip inside links / tables adds tab stops] → focusable only outside links; table rows use `title`.
- [Bundle] → six icons, already-used package.
