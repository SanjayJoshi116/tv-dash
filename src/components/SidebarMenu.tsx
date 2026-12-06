import { useMemo, useState } from 'react'
import { Menu, Tooltip, Typography } from 'antd'
import { FONT, SPACING } from '../constants/layout'
import { formatKeyHint } from '../utils/platform'
import { NAV_PAGES } from '../routes/pages'
import { prefetchPage } from '../routes/pageLoaders'
import type { PagePath } from '../routes/paths'

const { Text } = Typography

interface Props {
  collapsed: boolean
  selectedKey: string
  isDark: boolean
  onNavigate: (path: PagePath) => void
}

// The sidebar's nav Menu, built from the page table (no `page` field on the items — it would land on
// the <li> as an unknown DOM attribute). rc-menu focuses the <li> during keyboard navigation, so
// onFocus covers arrow keys too (prefetch on intent).
// Collapsed to icons, each item shows its label in a tooltip on hover AND keyboard focus: antd's own
// collapsed tooltip is hover-only, so it's off (`title: ''`) and ours follows `tipKey`. That state
// lives here, not in AppLayout, so hovering the rail re-renders only the menu — and it's only
// tracked while collapsed.
// Each item shows its go-to key (`nav.keys`) as a muted hint, in the tooltip too when collapsed.
// The hint is aria-hidden; the item's description says the keys in words ("Shortcut: G then S"),
// so its name stays the page name. Not aria-keyshortcuts: its space-separated list means
// alternatives ("G" or "S"), not a sequence. (The bottom nav, for touch, shows none.)
export function SidebarMenu({ collapsed, selectedKey, isDark, onNavigate }: Props) {
  const [tipKey, setTipKey] = useState<string | null>(null)
  const items = useMemo(
    () =>
      NAV_PAGES.map(({ page, path, nav: { label, icon: Icon, keys } }) => {
        const hint = formatKeyHint(keys)
        const show = () => {
          prefetchPage(page)
          if (collapsed) setTipKey(path)
        }
        const hide = () => {
          if (collapsed) setTipKey(null)
        }
        return {
          key: path,
          label: (
            <span style={{ display: 'flex', alignItems: 'center', gap: SPACING.sm }}>
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {label}
              </span>
              <Text
                type="secondary"
                aria-hidden
                style={{ flexShrink: 0, fontSize: FONT.caption, letterSpacing: 1 }}
              >
                {hint}
              </Text>
            </span>
          ),
          'aria-description': `Shortcut: ${keys.toUpperCase().split(' ').join(' then ')}`,
          title: '',
          icon: collapsed ? (
            <Tooltip
              title={
                <span>
                  {label}{' '}
                  {/* Not the item's secondary Text: the tooltip's dark background needs the
                      inherited light color, dimmed */}
                  <span aria-hidden style={{ opacity: 0.7, fontSize: FONT.caption }}>
                    {hint}
                  </span>
                </span>
              }
              placement="right"
              open={tipKey === path}
            >
              <span>
                <Icon />
              </span>
            </Tooltip>
          ) : (
            <Icon />
          ),
          onMouseEnter: show,
          onFocus: show,
          onMouseLeave: hide,
          onBlur: hide,
          // Per item, so the path keeps its type (antd's Menu onClick hands back a string key)
          onClick: () => onNavigate(path),
        }
      }),
    [collapsed, tipKey, onNavigate]
  )
  return (
    <Menu
      mode="inline"
      selectedKeys={[selectedKey]}
      theme={isDark ? 'dark' : 'light'}
      style={{ background: 'transparent', borderRight: 'none', flex: 1 }}
      items={items}
    />
  )
}
