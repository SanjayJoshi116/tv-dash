import { Button } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { formatKeys, isMac } from '../utils/platform'
import { requestQuickSwitcher } from '../utils/quickSwitcherEvents'
import { useBreakpoints } from '../hooks/useBreakpoints'
import { FONT } from '../constants/layout'

// Header search button: opens the quick switcher (GlobalShortcuts owns it). "Search" + the
// shortcut hint from md, icon only below.
export function QuickSwitcherButton() {
  const screens = useBreakpoints()
  const hint = formatKeys('Mod+k')
  return (
    <Button
      id="quick-switcher-button"
      icon={<SearchOutlined />}
      onClick={requestQuickSwitcher}
      aria-label={`Search shows (${hint})`}
      aria-keyshortcuts={isMac() ? 'Meta+K' : 'Control+K'}
      aria-haspopup="dialog"
    >
      {screens.md && (
        <>
          Search <span style={{ opacity: 0.55, fontSize: FONT.small, marginLeft: 4 }}>{hint}</span>
        </>
      )}
    </Button>
  )
}
