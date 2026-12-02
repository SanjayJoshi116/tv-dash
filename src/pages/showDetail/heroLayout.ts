import type { Screens } from '../../utils/responsiveColumns'

export interface HeroLayout {
  // Poster beside the text from md up, above it below that
  direction: 'row' | 'column'
  // The poster's (and the no-poster placeholder's) width; capped at 280px by the hero
  posterWidth: number | '100%'
}

// Show Detail's hero layout — shared by the page and its loading placeholder (ShowDetailSkeleton,
// main bundle: this module imports types only, so no page code comes with it)
export function heroLayout(screens: Partial<Screens>): HeroLayout {
  return {
    direction: screens.md ? 'row' : 'column',
    posterWidth: screens.xl ? 260 : screens.md ? 200 : '100%',
  }
}
