import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Empty } from 'antd'
import type { TvData, TvId } from '../types/series'
import type { RatingScale } from '../constants/colors'
import { SHOW_GRID_COLUMNS, SPACING, VISUALLY_HIDDEN } from '../constants/layout'
import { nextIndex } from '../utils/gridNav'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useGridWindow } from '../hooks/useGridWindow'
import { ShowCard, type SinceVisitMark } from './ShowCard'
import type { PersonalData } from '../types/personal'
import { personalEntry } from '../utils/personal'
import { useResponsiveColumns } from '../hooks/useBreakpoints'

interface Props {
  data: TvData
  // Shown under the empty message (ShowsPage: "Clear filters") — pass a memoized node, ShowGrid is memo'd
  emptyAction?: ReactNode
  // Shows' size=all: render only the rows near the visible area (from WINDOW_MIN cards)
  windowed?: boolean
  // The user's personal entries (favorite / dropped marks on the cards)
  personal?: PersonalData
  // Rating cutoffs in effect (the page's useRatingScale())
  ratingScale: RatingScale
  // Shows new / changed since the saved copy this visit started from (a stable Map)
  sinceVisit?: ReadonlyMap<TvId, SinceVisitMark> | undefined
}

// Below this many cards everything renders even with `windowed`
const WINDOW_MIN = 96

const HINT_ID = 'shows-grid-hint'

// The list's identity for focus memory: a new page / filter / sort starts at the first card.
// Every id in order (one page of cards), so a re-sort with the same ends still counts as new.
const listKeyOf = (data: TvData) => data.map((s) => s.tvId).join(',')

// The poster grid. One Tab stop (roving tabIndex): arrows / Home / End move between cards in the
// grid's own onKeyDown — not useHotkeys, which is for app-wide keys.
export const ShowGrid = memo(function ShowGrid({
  data,
  emptyAction,
  windowed = false,
  personal,
  ratingScale,
  sinceVisit,
}: Props) {
  const columnCount = useResponsiveColumns(SHOW_GRID_COLUMNS)
  const gridRef = useRef<HTMLDivElement>(null)
  // Poster srcset: one column of Content (capped at 1600px)
  const posterSizes = `calc(min(100vw, 1600px) / ${columnCount})`
  // Hover preview only with a hovering, fine pointer (not touch — long-press is the link menu)
  const preview = useMediaQuery('(hover: hover) and (pointer: fine)')

  // Keyed by the list (compared in render — no reset effect): a different list → card 0
  // Memoized: with windowing, ShowGrid re-renders on every row-range change while scrolling
  const listKey = useMemo(() => listKeyOf(data), [data])
  const [active, setActive] = useState({ key: listKey, index: 0 })
  const activeIndex = active.key === listKey ? Math.min(active.index, data.length - 1) : 0
  // Forget the old list's Tab stop as soon as the list changes, so coming back to it (page 1 → 2
  // → 1, filter A → B → A) starts at card 0 too. Render already shows card 0 for a new key, so
  // this only clears the memory. An effect, not a render-time adjustment (StrictMode, see CLAUDE.md).
  useEffect(() => {
    setActive((prev) => (prev.key === listKey ? prev : { key: listKey, index: 0 }))
  }, [listKey])

  // Stable per list, so memo'd cards keep their props; only the old / new Tab stop re-render
  const onGridFocus = useCallback(
    // Same index (focus back on the Tab stop) → same state, no re-render
    (index: number) =>
      setActive((prev) =>
        prev.key === listKey && prev.index === index ? prev : { key: listKey, index }
      ),
    [listKey]
  )

  // Windowing (size=all): only rows [firstRow, lastRow] are in the DOM; the grid's padding stands
  // in for the others
  const useWindow = windowed && data.length > WINDOW_MIN
  const win = useGridWindow(useWindow, gridRef, data.length, columnCount, SPACING.lg)
  const rows = Math.ceil(data.length / columnCount)
  const firstIndex = win.firstRow * columnCount
  const endIndex = Math.min(data.length, (win.lastRow + 1) * columnCount)
  // One Tab stop always: the remembered card, or the first rendered one while it's off-screen
  const tabStopIndex =
    activeIndex >= firstIndex && activeIndex < endIndex ? activeIndex : firstIndex

  // Keyboard target outside the window: scroll it into range, focus once it's rendered. Keyed by the
  // list (like `active`) and dropped on a pointer press, so a target that never rendered can't steal
  // focus later
  const [pending, setPending] = useState<{ key: string; index: number } | null>(null)
  const pendingFocus = pending?.key === listKey ? pending.index : null
  const setPendingFocus = (index: number | null) =>
    setPending(index == null ? null : { key: listKey, index })
  const focusOffscreen = (index: number) => {
    setPendingFocus(index)
    win.scrollToIndex(index)
  }
  useLayoutEffect(() => {
    if (pendingFocus == null) return
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-grid-index="${pendingFocus}"]`)
    if (!el) return
    el.focus()
    el.scrollIntoView({ block: 'nearest' })
    // Done: the target exists and has focus
    setPending(null)
  }, [pendingFocus, firstIndex, endIndex])

  // Tab (keyboard focus from outside the grid) onto the fallback Tab stop while the remembered card
  // is outside the rendered rows: go to the remembered card instead. `activeIndex` is still the
  // remembered one here — the card's own focus handler updates it after this render.
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    if (!useWindow || gridRef.current?.contains(e.relatedTarget as Node | null)) return
    const target = e.target as HTMLElement
    if (!target.matches(':focus-visible') || target.dataset.gridIndex == null) return
    if (
      Number(target.dataset.gridIndex) !== activeIndex &&
      (activeIndex < firstIndex || activeIndex >= endIndex)
    ) {
      focusOffscreen(activeIndex)
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Only keys on a card itself (not a nested control), and not with Alt (browser history)
    const raw = (e.target as HTMLElement).dataset.gridIndex
    if (raw == null || e.altKey) return
    const from = Number(raw)
    const to = nextIndex(from, e.key, {
      count: data.length,
      columns: columnCount,
      ctrl: e.ctrlKey || e.metaKey,
    })
    if (to == null) return
    // Handled (even at an edge): no Content scroll
    e.preventDefault()
    if (to === from) return
    const target = gridRef.current?.querySelector<HTMLElement>(`[data-grid-index="${to}"]`)
    if (target) return target.focus()
    focusOffscreen(to)
  }

  if (!data.length) {
    return (
      <Empty description="No shows match your filters" style={{ marginTop: 48 }}>
        {emptyAction}
      </Empty>
    )
  }

  return (
    // onKeyDown is delegated from the focused card (each card is the interactive element, roving
    // tabIndex) — the group itself never takes focus
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={gridRef}
      id="shows-grid"
      role="group"
      aria-label="Shows"
      aria-describedby={HINT_ID}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onPointerDown={() => setPending(null)}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columnCount}, 1fr)`,
        gap: SPACING.lg,
        // The skipped rows' height (0 when not windowed: the hook returns the full range then)
        paddingTop: win.firstRow * win.rowPitch,
        paddingBottom: SPACING.lg + (rows - 1 - win.lastRow) * win.rowPitch,
      }}
    >
      <span id={HINT_ID} style={VISUALLY_HIDDEN}>
        Use the arrow keys to move between shows, Home and End for the row, Enter to open (each show
        is a link).
      </span>
      {data.slice(firstIndex, endIndex).map((series, j) => {
        const i = firstIndex + j
        return (
          <ShowCard
            key={series.tvId}
            series={series}
            gridIndex={i}
            tabStop={i === tabStopIndex}
            onGridFocus={onGridFocus}
            posterSizes={posterSizes}
            preview={preview}
            mine={personal && personalEntry(personal, series.tvId)}
            ratingScale={ratingScale}
            sinceVisit={sinceVisit?.get(series.tvId)}
          />
        )
      })}
    </div>
  )
})
