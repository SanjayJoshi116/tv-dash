import { memo, useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Empty, Grid } from 'antd'
import type { TvSeries } from '../types/series'
import { SHOW_GRID_COLUMNS, SPACING, VISUALLY_HIDDEN, responsiveColumns } from '../constants/ui'
import { nextIndex } from '../utils/gridNav'
import { ShowCard } from './ShowCard'

interface Props {
  data: TvSeries[]
  // Shown under the empty message (ShowsPage: "Clear filters") — pass a memoized node, ShowGrid is memo'd
  emptyAction?: ReactNode
}

const HINT_ID = 'shows-grid-hint'

// The list's identity for focus memory: a new page / filter / sort starts at the first card.
// Every id in order (one page of cards), so a re-sort with the same ends still counts as new.
const listKeyOf = (data: TvSeries[]) => data.map(s => s.tvId).join(',')

// The poster grid. One Tab stop (roving tabIndex): arrows / Home / End move between cards in the
// grid's own onKeyDown — not useHotkeys, which is for app-wide keys.
export const ShowGrid = memo(function ShowGrid({ data, emptyAction }: Props) {
  const screens = Grid.useBreakpoint()
  const columnCount = responsiveColumns(screens, SHOW_GRID_COLUMNS)
  const gridRef = useRef<HTMLDivElement>(null)

  // Keyed by the list (compared in render — no reset effect): a different list → card 0
  const listKey = listKeyOf(data)
  const [active, setActive] = useState({ key: listKey, index: 0 })
  const activeIndex = active.key === listKey ? Math.min(active.index, data.length - 1) : 0
  // Forget the old list's Tab stop as soon as the list changes, so coming back to it (page 1 → 2
  // → 1, filter A → B → A) starts at card 0 too. Render already shows card 0 for a new key, so
  // this only clears the memory. An effect, not a render-time adjustment (StrictMode, see CLAUDE.md).
  useEffect(() => {
    setActive(prev => (prev.key === listKey ? prev : { key: listKey, index: 0 }))
  }, [listKey])

  // Stable per list, so memo'd cards keep their props; only the old / new Tab stop re-render
  const onGridFocus = useCallback(
    // Same index (focus back on the Tab stop) → same state, no re-render
    (index: number) => setActive(prev => (prev.key === listKey && prev.index === index ? prev : { key: listKey, index })),
    [listKey]
  )

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Only keys on a card itself (not a nested control), and not with Alt (browser history)
    const raw = (e.target as HTMLElement).dataset.gridIndex
    if (raw == null || e.altKey) return
    const from = Number(raw)
    const to = nextIndex(from, e.key, { count: data.length, columns: columnCount, ctrl: e.ctrlKey || e.metaKey })
    if (to == null) return
    // Handled (even at an edge): no Content scroll
    e.preventDefault()
    if (to === from) return
    gridRef.current?.querySelector<HTMLElement>(`[data-grid-index="${to}"]`)?.focus()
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
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columnCount}, 1fr)`,
        gap: SPACING.lg,
        paddingBottom: SPACING.lg,
      }}
    >
      <span id={HINT_ID} style={VISUALLY_HIDDEN}>
        Use the arrow keys to move between shows, Home and End for the row, Enter to open.
      </span>
      {data.map((series, i) => (
        <ShowCard key={series.tvId} series={series} gridIndex={i} tabStop={i === activeIndex} onGridFocus={onGridFocus} />
      ))}
    </div>
  )
})
