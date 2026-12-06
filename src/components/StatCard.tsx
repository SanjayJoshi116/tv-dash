import type { ReactNode } from 'react'
import { Link, type To } from 'react-router-dom'
import { Card, Statistic, Tooltip, type StatisticProps } from 'antd'
import { InfoCircleOutlined } from '@ant-design/icons'
import { FONT, PLAIN_LINK, VISUALLY_HIDDEN } from '../constants/layout'
import { withAlpha } from '../utils/color'
import { useCountUp } from '../hooks/useCountUp'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import type { TvId } from '../types/series'
import { ShowLink } from './ShowLink'
import { formatCount } from '../utils/format'

interface Props {
  title: string
  value: string | number
  color: string
  prefix: ReactNode
  suffix?: string | undefined
  precision?: number | undefined
  // e.g. String for a year: no thousands separator ("2,019"), and a formatted value doesn't count up
  formatter?: StatisticProps['formatter'] | undefined
  shadow: string
  // compact: smaller icon badge + value, ellipsized (full value on hover) — for dense grids
  compact?: boolean | undefined
  // Hover text override for compact tiles (e.g. Hours Watched → "72 h · 4,350 min · 0.01 years")
  hover?: string
  // One-sentence definition behind an info button (hover + keyboard focus)
  info?: string
  // The tile is a link to Shows: the Shows path, showsLink() or progressLink() (safe link sources).
  // Ignored for an unknown value ('–'). No StatCard renders on Shows, so it always leaves the page
  to?: To | undefined
  // The tile opens this show instead (a <ShowLink>: prefetch, cross-fade). Ignored for '–'
  showId?: TvId | undefined
  // What the link does, appended to its name ("Top Genre: Drama — view shows")
  toLabel?: string
}

// Hover text matching what the tile renders (precision + suffix), not the raw float
function hoverText(
  value: string | number,
  precision?: number,
  suffix?: string,
  formatted = false
): string {
  const v =
    typeof value === 'number' && !formatted
      ? precision != null
        ? value.toFixed(precision)
        : formatCount(value)
      : String(value)
  return suffix ? `${v} ${suffix}` : v
}

type ValueProps = Pick<
  Props,
  'title' | 'value' | 'suffix' | 'precision' | 'formatter' | 'color' | 'compact'
>

// The Statistic itself — its own component, so the count-up's per-frame state re-renders only this,
// not the tile's Card / Link / Tooltip. Plain quantities count up once on first display (not under
// reduced motion, not for a formatted value such as a year); hidden from assistive tech, which
// gets the exact value from StatCard.
function TileValue({ title, value, suffix, precision, formatter, color, compact }: ValueProps) {
  const reducedMotion = usePrefersReducedMotion()
  const counts = typeof value === 'number' && !formatter
  const animated = useCountUp(counts ? value : 0, counts && !reducedMotion)
  // Mid-animation numbers keep the tile's precision (integers stay integers)
  const shown = counts ? (precision != null ? animated : Math.round(animated)) : value
  return (
    <div aria-hidden="true">
      <Statistic
        title={title}
        value={shown}
        suffix={suffix}
        {...(precision != null ? { precision } : {})}
        {...(formatter ? { formatter } : {})}
        valueStyle={
          compact
            ? {
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color,
                fontWeight: 700,
                fontSize: FONT.stat,
              }
            : { color, fontWeight: 700 }
        }
      />
    </div>
  )
}

// Stat tile: tinted icon badge + colored top border + colored value (TileValue)
export function StatCard({
  title,
  value,
  color,
  prefix,
  suffix,
  precision,
  formatter,
  shadow,
  compact,
  hover,
  info,
  to,
  showId,
  toLabel = 'view shows',
}: Props) {
  const exact = hoverText(value, precision, suffix, formatter != null)
  const badge = compact ? 36 : 40
  const known = value !== '–'
  const link = to != null && known ? to : undefined
  const show = showId != null && known ? showId : undefined
  // Its `to` link always leaves the page (Dashboard / Statistics → Shows): cross-fade unless reduced
  // motion. A link that could stay on the page would need useGo's same-page check instead
  const reducedMotion = usePrefersReducedMotion()

  const card = (
    <Card
      size="small"
      hoverable={link != null || show != null}
      style={{
        height: '100%',
        borderRadius: 10,
        border: `1px solid ${withAlpha(color, 0.25)}`,
        borderTop: `3px solid ${color}`,
        boxShadow: shadow,
      }}
      styles={{
        body: {
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          paddingRight: info ? 32 : undefined,
        },
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: badge,
          height: badge,
          borderRadius: compact ? 8 : 10,
          background: withAlpha(color, 0.13),
          color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: compact ? 16 : 18,
          flexShrink: 0,
        }}
      >
        {prefix}
      </div>
      {/* minWidth 0: a flex child won't shrink below its content otherwise, so the compact
          value's ellipsis would never kick in and the text would overflow the card */}
      <div style={{ flex: 1, minWidth: 0 }} title={compact ? (hover ?? exact) : undefined}>
        {/* Screen readers: title + exact value once; the (animating) Statistic is hidden from them */}
        <span style={VISUALLY_HIDDEN}>{`${title}: ${exact}`}</span>
        <TileValue
          title={title}
          value={value}
          suffix={suffix}
          precision={precision}
          formatter={formatter}
          color={color}
          compact={compact}
        />
      </div>
    </Card>
  )

  return (
    <div style={{ position: 'relative', height: '100%' }}>
      {show != null ? (
        <ShowLink
          tvId={show}
          ariaLabel={`${title}: ${exact} — ${toLabel}`}
          style={{ height: '100%' }}
        >
          {card}
        </ShowLink>
      ) : link != null ? (
        <Link
          to={link}
          viewTransition={!reducedMotion}
          aria-label={`${title}: ${exact} — ${toLabel}`}
          style={{ ...PLAIN_LINK, height: '100%' }}
        >
          {card}
        </Link>
      ) : (
        card
      )}
      {/* Outside the link — no nested interactive elements */}
      {info && (
        <Tooltip title={info} trigger={['hover', 'focus']}>
          <button
            type="button"
            aria-label={`About ${title}`}
            style={{
              position: 'absolute',
              top: 8,
              right: 6,
              padding: 4,
              lineHeight: 0,
              border: 0,
              background: 'transparent',
              color: 'inherit',
              opacity: 0.6,
              cursor: 'help',
            }}
          >
            <InfoCircleOutlined />
          </button>
        </Tooltip>
      )}
    </div>
  )
}
