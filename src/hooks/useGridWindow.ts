import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

// The app's scroll container (AppLayout's Content) — Content, not window, scrolls
export const SCROLL_CONTAINER_ID = 'app-content'
// Rows rendered above / below the visible ones
const OVERSCAN_ROWS = 2

export interface GridWindow {
  // Rendered rows [firstRow, lastRow] (inclusive); everything when disabled
  firstRow: number
  lastRow: number
  // Measured row pitch (card height + row gap), px
  rowPitch: number
  // Scrolls the container so item `index`'s row is in view
  scrollToIndex: (index: number) => void
}

// The grid's top inside the scrolled content (its own windowing padding included in the box)
const gridTopIn = (grid: HTMLElement, container: HTMLElement) =>
  grid.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop

// Windowed rendering for a CSS grid of uniform rows inside #app-content: tracks the container's
// scroll (rAF-throttled) and the grid's size (ResizeObserver, resize), measures the row pitch from
// the first rendered card, and says which rows to render. The grid pads itself by the skipped rows' height, so the scroll height — and with it
// scroll restoration on Back — is the full list's from the first render.
export function useGridWindow(
  enabled: boolean,
  gridRef: RefObject<HTMLElement | null>,
  count: number,
  columns: number,
  gap: number
): GridWindow {
  const rows = Math.ceil(count / columns)
  const [rowPitch, setRowPitch] = useState(400)
  const [range, setRange] = useState({ firstRow: 0, lastRow: Math.min(rows - 1, 5) })
  // Latest values for the stable `measure` / listeners (no re-subscribing per keystroke or pitch)
  const latest = useRef({ rows, rowPitch, columns })
  useLayoutEffect(() => {
    latest.current = { rows, rowPitch, columns }
  })

  const measure = useCallback(() => {
    const { rows, rowPitch } = latest.current
    const grid = gridRef.current
    const container = document.getElementById(SCROLL_CONTAINER_ID)
    if (!grid || !container) return
    const card = grid.querySelector<HTMLElement>('[data-grid-index]')
    const pitch = card ? card.getBoundingClientRect().height + gap : rowPitch
    if (pitch > gap && Math.abs(pitch - rowPitch) > 0.5) setRowPitch(pitch)
    const p = pitch > gap ? pitch : rowPitch
    const gridTop = gridTopIn(grid, container)
    const firstVisible = Math.floor((container.scrollTop - gridTop) / p)
    const lastVisible = Math.floor((container.scrollTop + container.clientHeight - gridTop) / p)
    const firstRow = Math.max(0, Math.min(rows - 1, firstVisible - OVERSCAN_ROWS))
    const lastRow = Math.max(firstRow, Math.min(rows - 1, lastVisible + OVERSCAN_ROWS))
    setRange((prev) =>
      prev.firstRow === firstRow && prev.lastRow === lastRow ? prev : { firstRow, lastRow }
    )
  }, [gridRef, gap])

  // Layout effect: the window is right before paint (no blank flash after a list / size change)
  useLayoutEffect(() => {
    if (enabled) measure()
  }, [enabled, measure, count, columns])

  useEffect(() => {
    if (!enabled) return
    const container = document.getElementById(SCROLL_CONTAINER_ID)
    if (!container) return
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        measure()
      })
    }
    container.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    // The grid itself (always mounted): its size follows the cards', unlike a first card that
    // scrolls out of the window and unmounts
    const grid = gridRef.current
    const observer =
      typeof ResizeObserver !== 'undefined' && grid ? new ResizeObserver(onScroll) : null
    if (observer && grid) observer.observe(grid)
    return () => {
      container.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      observer?.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [enabled, measure, gridRef])

  const scrollToIndex = useCallback(
    (index: number) => {
      const grid = gridRef.current
      const container = document.getElementById(SCROLL_CONTAINER_ID)
      if (!grid || !container) return
      const { columns, rowPitch } = latest.current
      const row = Math.floor(index / columns)
      container.scrollTop = Math.max(
        0,
        gridTopIn(grid, container) + row * rowPitch - container.clientHeight / 2 + rowPitch / 2
      )
      // Next frame (no forced layout here); also covers a scroll that didn't move (no scroll event)
      requestAnimationFrame(measure)
    },
    [gridRef, measure]
  )

  if (!enabled) return { firstRow: 0, lastRow: Math.max(0, rows - 1), rowPitch, scrollToIndex }
  // Clamp a stale range to the current list (render before the layout effect runs)
  const lastRow = Math.min(range.lastRow, Math.max(0, rows - 1))
  return { firstRow: Math.min(range.firstRow, lastRow), lastRow, rowPitch, scrollToIndex }
}
