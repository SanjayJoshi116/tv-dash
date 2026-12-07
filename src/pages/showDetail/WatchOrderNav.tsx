import { Tag, Typography } from 'antd'
import { LeftOutlined, RightOutlined } from '@ant-design/icons'
import type { TvSeries } from '../../types/series'
import { showName, type WatchOrderNeighbors } from '../../utils/derive'
import type { ShowDetailShortcutKey } from '../../constants/shortcuts'
import { useHotkeys, type HotkeyMap } from '../../hooks/useHotkeys'
import { ShowLink } from '../../components/ShowLink'
import { FONT, SPACING } from '../../constants/layout'
import { useGo } from '../../routes/useGo'
import { showPath } from '../../routes/paths'
import { clearMorphNames } from '../../utils/posterMorph'

const { Text } = Typography

// Link to a neighbour in watch order (a ShowLink: cross-fades; no poster here, so no morph). `tvId` is a parsed positive integer — no CSV text in the URL.
function NeighborLink({ show, dir }: { show: TvSeries; dir: 'before' | 'after' }) {
  const name = showName(show)
  const label = dir === 'before' ? 'Watched before' : 'Watched after'
  return (
    <ShowLink
      tvId={show.tvId}
      id={`watch-order-${dir}`}
      ariaLabel={`${label}: ${name}`}
      plain={false}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: SPACING.xs + 2,
        minWidth: 0,
        maxWidth: '100%',
        flexDirection: dir === 'before' ? 'row' : 'row-reverse',
      }}
    >
      {dir === 'before' ? <LeftOutlined /> : <RightOutlined />}
      <span
        style={{
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          textAlign: dir === 'before' ? 'left' : 'right',
        }}
      >
        <Text type="secondary" style={{ fontSize: FONT.caption, lineHeight: 1.3 }}>
          {label}
        </Text>
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: '28ch',
            fontSize: FONT.body,
          }}
        >
          {name}
        </span>
      </span>
    </ShowLink>
  )
}

// "← Watched before · #n of N in watch order · Watched after →" + `[` / `]` (useHotkeys skips
// typing targets, modifiers and open dialogs). Mounted only for a found show, so the keys exist on
// Show Detail only.
export function WatchOrderNav({ neighbors }: { neighbors: WatchOrderNeighbors }) {
  const go = useGo()
  const { position, total, before, after } = neighbors

  // Record<ShowDetailShortcutKey<'watchOrder'>, …>: a 'watchOrder' entry in PAGE_SHORTCUTS.showDetail
  // without a handler fails to compile ('yourTake' keys: PersonalCard)
  const handlers: Record<ShowDetailShortcutKey<'watchOrder'>, () => void> = {
    // As a click on the links (ShowLink → nameMorphSource): cross-fade only, the old hero's
    // poster doesn't slide into the new one
    '[': () => {
      if (!before) return
      clearMorphNames()
      go(showPath(before.tvId))
    },
    ']': () => {
      if (!after) return
      clearMorphNames()
      go(showPath(after.tvId))
    },
  }
  useHotkeys(handlers as HotkeyMap)

  const side = { flex: '1 1 0', minWidth: 0, display: 'flex' } as const
  return (
    <nav
      aria-label="Watch order"
      id="watch-order"
      style={{ display: 'flex', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.lg }}
    >
      <div style={{ ...side, justifyContent: 'flex-start' }}>
        {before && <NeighborLink show={before} dir="before" />}
      </div>
      <Tag id="watch-order-position" style={{ margin: 0, flexShrink: 0 }}>
        #{position} of {total} in watch order
      </Tag>
      <div style={{ ...side, justifyContent: 'flex-end' }}>
        {after && <NeighborLink show={after} dir="after" />}
      </div>
    </nav>
  )
}
