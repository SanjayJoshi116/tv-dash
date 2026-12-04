import { useTheme } from '../ThemeContext'
import { useOpenProgress } from '../context/useTvDataContext'
import { FONT, VISUALLY_HIDDEN, cardShadow } from '../constants/layout'
import { BOTTOM_NAV_HEIGHT } from './BottomNav'

interface Props {
  // Below lg the fixed bottom nav occupies the bottom edge: sit above it
  aboveBottomNav: boolean
}

// "Reading <name>… 42%" while a big local file (picked or dropped) is parsed in the background — the
// Data panel closes as soon as a file is picked, so this chip is the one place for it. Reads the
// progress straight from the store (useOpenProgress), so each step re-renders only this chip, not
// the shell. Screen readers hear the file once (the live region's text doesn't change per percent);
// the changing percent is visual only.
export function OpenProgressChip({ aboveBottomNav }: Props) {
  const theme = useTheme()
  const progress = useOpenProgress()
  if (!progress) return null
  return (
    <div
      id="file-open-progress"
      style={{
        position: 'fixed',
        insetBlockEnd: 16 + (aboveBottomNav ? BOTTOM_NAV_HEIGHT : 0),
        insetInlineEnd: 16,
        zIndex: 1500,
        padding: '6px 12px',
        borderRadius: 8,
        background: theme.headerBg,
        border: `1px solid ${theme.borderColor}`,
        color: theme.chartText,
        fontSize: FONT.body,
        boxShadow: cardShadow(theme),
        pointerEvents: 'none',
      }}
    >
      <span role="status" style={VISUALLY_HIDDEN}>
        Reading {progress.name}…
      </span>
      <span id="file-open-progress-label" aria-hidden="true">
        Reading {progress.name}… {progress.percent}%
      </span>
    </div>
  )
}
