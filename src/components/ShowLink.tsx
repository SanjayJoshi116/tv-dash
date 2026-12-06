import { forwardRef, type AnchorHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import type { TvId } from '../types/series'
import { Link } from 'react-router-dom'
import { prefetchShowDetail } from '../routes/pageLoaders'
import { PLAIN_LINK } from '../constants/layout'
import { showPath } from '../routes/paths'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { isPlainClick } from '../utils/a11y'
import { nameMorphSource } from '../utils/posterMorph'
import { normalizePath } from '../utils/pageTitle'
import { stripBase } from '../constants/paths'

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
  // false: a text link in the theme's link look (antd's anchor color / hover, ShowTable's names,
  // the not-found suggestions) instead of the plain card look (PLAIN_LINK)
  plain?: boolean
}

// Every element that opens a show (Shows grid cards, Dashboard cards / rows, More like this): a
// real <a> — Enter, middle / Ctrl-click, open in new tab, copy link — with Show Detail's code
// prefetched on hover / focus. Forwards its ref and other anchor props (merging onMouseEnter /
// onFocus with the prefetch), so wrappers such as antd Popover / Tooltip can anchor on it directly.
// Focus ring = the browser's default <a> outline (never set outline inline).
export const ShowLink = forwardRef<HTMLAnchorElement, Props>(function ShowLink(
  {
    tvId,
    ariaLabel,
    children,
    style,
    gridIndex,
    plain = true,
    onMouseEnter,
    onFocus,
    onClick,
    ...rest
  },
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
        if (isPlainClick(e)) {
          // The show already open (e.g. the quick switcher on its own page): nothing to navigate
          // to — no transition (same page) and the hero keeps its name. Read at click time, not
          // via useLocation(): that would re-render every card on each URL change
          if (normalizePath(stripBase(window.location.pathname)) === showPath(tvId))
            e.preventDefault()
          // Runs before the link navigates: this link's poster (if any) is the one that moves into
          // the hero (utils/posterMorph.ts). Not for a new tab / window, nor under reduced motion
          else if (!reducedMotion) nameMorphSource(e.currentTarget)
        }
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
      style={plain ? { ...PLAIN_LINK, ...style } : style}
    >
      {children}
    </Link>
  )
})
