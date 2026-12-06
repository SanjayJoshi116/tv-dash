import { forwardRef, type AnchorHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import type { TvId } from '../types/series'
import { Link } from 'react-router-dom'
import { prefetchShowDetail } from '../routes/pageLoaders'
import { PLAIN_LINK } from '../constants/layout'
import { showPath } from '../routes/paths'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { isPlainClick } from '../utils/a11y'
import { nameMorphSource } from '../utils/posterMorph'

type AnchorProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'href' | 'aria-label' | 'style' | 'children'
>

interface Props extends AnchorProps {
  // Validated positive integer (parseSeriesCsv) — the href is /shows/<tvId>, never CSV text
  tvId: TvId
  ariaLabel: string
  children: ReactNode
  style?: CSSProperties
  // Shows grid roving focus: the card's index for arrow-key navigation (tabIndex passes through)
  gridIndex?: number | undefined
}

// Every element that opens a show (Shows grid cards, Dashboard cards / rows, More like this): a
// real <a> — Enter, middle / Ctrl-click, open in new tab, copy link — with Show Detail's code
// prefetched on hover / focus. Forwards its ref and other anchor props (merging onMouseEnter /
// onFocus with the prefetch), so wrappers such as antd Popover / Tooltip can anchor on it directly.
// Focus ring = the browser's default <a> outline (never set outline inline).
export const ShowLink = forwardRef<HTMLAnchorElement, Props>(function ShowLink(
  { tvId, ariaLabel, children, style, gridIndex, onMouseEnter, onFocus, onClick, ...rest },
  ref
) {
  // Opening a show is a page change: cross-fade + poster morph, unless reduced motion
  const reducedMotion = usePrefersReducedMotion()
  return (
    <Link
      {...rest}
      ref={ref}
      to={showPath(tvId)}
      viewTransition={!reducedMotion}
      onClick={(e) => {
        // Runs before the link navigates: this link's poster (if any) is the one that moves into
        // the hero (utils/posterMorph.ts). Not for a new tab / window, nor under reduced motion
        if (!reducedMotion && isPlainClick(e)) nameMorphSource(e.currentTarget)
        onClick?.(e)
      }}
      aria-label={ariaLabel}
      data-grid-index={gridIndex}
      onMouseEnter={(e) => {
        prefetchShowDetail()
        onMouseEnter?.(e)
      }}
      onFocus={(e) => {
        prefetchShowDetail()
        onFocus?.(e)
      }}
      style={style ? { ...PLAIN_LINK, ...style } : PLAIN_LINK}
    >
      {children}
    </Link>
  )
})
