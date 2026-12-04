import type { ReactNode, RefObject } from 'react'
import { Typography, theme as antTheme } from 'antd'
import { useTheme } from '../ThemeContext'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { useScrollDirection } from '../hooks/useScrollDirection'
import { prefetchPage } from '../routes/pageLoaders'
import type { PageKey } from '../routes/pages'
import type { PagePath } from '../routes/paths'
import { normalizePath } from '../utils/pageTitle'
import { THEME_PARAM } from '../themes'
import { FONT } from '../constants/layout'
import { MOTION, transition } from '../constants/motion'

const { Text } = Typography

export const BOTTOM_NAV_HEIGHT = 60

// A primary nav route (AppLayout's NAV_ITEMS): `page` = the code prefetched on intent
export type NavItem = { key: PagePath; label: string; icon: ReactNode; page: PageKey }

interface Props {
  items: NavItem[]
  selectedKey: string
  pathname: string
  // The URL's query (filters, tab, scope…) — a tap only scrolls to the top on the plain page
  search: string
  // The scroll container (AppLayout's Content — not window)
  scrollRef: RefObject<HTMLElement | null>
  onNavigate: (path: PagePath) => void
}

// Mobile (below lg) fixed bottom nav. Hides on scroll-down, reappears on scroll-up / near the top.
// Owns its visibility state so a scroll-direction flip re-renders only this bar, not the whole
// shell. AppLayout mounts it only while `broken`, so entering mobile always starts visible.
export function BottomNav({ items, selectedKey, pathname, search, scrollRef, onNavigate }: Props) {
  const theme = useTheme()
  const reducedMotion = usePrefersReducedMotion()
  const { token } = antTheme.useToken()
  // Auto-hides on scroll-down, back on scroll-up / near the top / after navigating (pathname)
  const [visible, show] = useScrollDirection(scrollRef, { resetKey: pathname })

  const rest = new URLSearchParams(search)
  rest.delete(THEME_PARAM)
  const plainQuery = rest.toString() === ''

  return (
    <nav
      style={{
        position: 'fixed',
        insetBlockEnd: 0,
        insetInlineStart: 0,
        insetInlineEnd: 0,
        height: BOTTOM_NAV_HEIGHT,
        paddingBottom: 'env(safe-area-inset-bottom)',
        display: 'flex',
        background: theme.headerBg,
        borderTop: `1px solid ${theme.borderColor}`,
        zIndex: 1000,
        transform: visible ? 'translateY(0)' : 'translateY(100%)',
        // Reduced motion: still hides/shows, just without the slide
        transition: transition(MOTION.bottomNav, reducedMotion),
      }}
    >
      {items.map((item) => {
        const active = item.key === selectedKey
        // Exactly this page, unfiltered (not Show Detail under Shows, not /shows?genre=…): a tap scrolls
        // back to the top instead — no navigation, no history entry. With filters / a tab / a scope it
        // navigates to the plain page, like the sidebar (?theme= alone doesn't count)
        const here = item.key === normalizePath(pathname) && plainQuery
        const onTap = () => {
          if (!here) return onNavigate(item.key)
          scrollRef.current?.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
          show()
        }
        return (
          <button
            key={item.key}
            onClick={onTap}
            // Touch has no hover: pointerdown fires before click, so the chunk starts loading first
            onPointerDown={() => prefetchPage(item.page)}
            onFocus={() => prefetchPage(item.page)}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              border: 'none',
              background: 'transparent',
              color: active ? token.colorPrimary : token.colorTextSecondary,
              fontSize: 20, // icon size (one-off, not a text role)
              cursor: 'pointer',
            }}
          >
            {item.icon}
            <Text style={{ fontSize: FONT.caption, color: 'inherit' }}>{item.label}</Text>
          </button>
        )
      })}
    </nav>
  )
}
