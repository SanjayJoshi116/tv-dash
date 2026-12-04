import { useMemo, useState } from 'react'
import { Menu, Tooltip } from 'antd'
import { NAV_PAGES } from '../routes/pages'
import { prefetchPage } from '../routes/pageLoaders'
import type { PagePath } from '../routes/paths'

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
export function SidebarMenu({ collapsed, selectedKey, isDark, onNavigate }: Props) {
  const [tipKey, setTipKey] = useState<string | null>(null)
  const items = useMemo(
    () =>
      NAV_PAGES.map(({ page, path, nav: { label, icon: Icon } }) => {
        const show = () => {
          prefetchPage(page)
          if (collapsed) setTipKey(path)
        }
        const hide = () => {
          if (collapsed) setTipKey(null)
        }
        return {
          key: path,
          label,
          title: '',
          icon: collapsed ? (
            <Tooltip title={label} placement="right" open={tipKey === path}>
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
