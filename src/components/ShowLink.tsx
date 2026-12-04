import { forwardRef, type AnchorHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import type { TvId } from '../types/series'
import { Link } from 'react-router-dom'
import { prefetchShowDetail } from '../routes/pageLoaders'
import { PLAIN_LINK } from '../constants/layout'
import { showPath } from '../routes/paths'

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
  { tvId, ariaLabel, children, style, gridIndex, onMouseEnter, onFocus, ...rest },
  ref
) {
  return (
    <Link
      {...rest}
      ref={ref}
      to={showPath(tvId)}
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
