import { useMemo } from 'react'
import type { SystemPreferences } from '../types/theme'
import { useMediaQuery } from './useMediaQuery'

// The OS preferences the System theme follows, live (AppThemeProvider's theme, ThemeToggle's System
// preview) — a new input is added here and in resolveThemeName / the boot script
export function useSystemPreferences(): SystemPreferences {
  const dark = useMediaQuery('(prefers-color-scheme: dark)')
  const moreContrast = useMediaQuery('(prefers-contrast: more)')
  return useMemo(() => ({ dark, moreContrast }), [dark, moreContrast])
}
