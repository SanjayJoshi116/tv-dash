import { useCallback, useState } from 'react'
import { SIDEBAR_KEY } from '../utils/settings'

// The desktop sidebar's collapsed state, kept in its own `tvdash-sidebar` key (intentionally apart
// from tvdash-settings; resetSettings clears it too). Storage errors are ignored both ways: blocked
// storage → expanded, and a failed write just isn't remembered.
export function useSidebarCollapsed(): [boolean, (collapsed: boolean) => void] {
  const [collapsed, setCollapsedState] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === 'true'
    } catch {
      return false
    }
  })
  const setCollapsed = useCallback((v: boolean) => {
    setCollapsedState(v)
    try {
      localStorage.setItem(SIDEBAR_KEY, String(v))
    } catch {
      /* ignore storage errors */
    }
  }, [])
  return [collapsed, setCollapsed]
}
