## Context

Four places build genre tags by hand (`ShowCard`, `ShowTable`, `ShowDetailPage`, `WatchPicker`) with slightly different styles. `constants/colors.ts` is imported by utils, so icons stay out of it (same split as `StatusTag`).

## Goals / Non-Goals

**Goals:** one `GenreTag`; icons for common genres; consistent tag style.
**Non-Goals:** icons in the genre filter select or charts; custom SVGs.

## Decisions

- **Icons from `@ant-design/icons`** (no new dependency); starting set below, swapped in review if one is illegible at 11px:

  | Genre | Icon |
  |---|---|
  | Action & Adventure | `ThunderboltOutlined` |
  | Animation | `BgColorsOutlined` |
  | Comedy | `SmileOutlined` |
  | Crime | `SafetyOutlined` |
  | Documentary | `VideoCameraOutlined` |
  | Drama | `HeartOutlined` |
  | Family / Kids | `TeamOutlined` / `RocketOutlined` |
  | Mystery | `QuestionCircleOutlined` |
  | Sci-Fi & Fantasy | `ExperimentOutlined` |
  | others | none |

  `Partial<Record<TvGenre, …>>` — not every genre needs one; lookup via `lookup()` (CSV text).
- **Props:** `genre: string`, `icon?: boolean` (default `true`), `style?` merged last. Default style `{ margin: 0, fontSize: FONT.caption }` (the common one today); Show Detail passes nothing extra.
- Pure props component; no context.

## Risks / Trade-offs

- [Grid cards get wider tags → wrap] → check at `xs`; fall back to `icon={false}` on cards if needed (decided in review, noted in tasks).
- [Icon meaning is fuzzy for some genres] → decorative only; text remains.
