import { useSyncExternalStore } from 'react'
import { FIXED_RATING_SCALE, type RatingScale, type RatingTiers } from '../constants/colors'
import { readyData, useTvData } from '../context/useTvDataContext'
import { readSetting, subscribeSetting, writeSetting } from '../utils/settingsSchema'
import { relativeRatingScale } from '../utils/derive'

// The `ratingTiers` setting, live: this tab's own changes (setRatingTiers — an own write fires no
// storage event) and other tabs' (subscribeSetting). The stored value is the snapshot, read through
// readSetting, so there's no second copy to keep in step; a reset (missing key) reads 'fixed'.
const listeners = new Set<() => void>()

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  const off = subscribeSetting('ratingTiers', onChange)
  return () => {
    listeners.delete(onChange)
    off()
  }
}

const getSnapshot = (): RatingTiers => readSetting('ratingTiers')
const serverSnapshot = (): RatingTiers => 'fixed'

export function setRatingTiers(value: RatingTiers): void {
  writeSetting('ratingTiers', value)
  for (const l of [...listeners]) l()
}

export function useRatingTiers(): RatingTiers {
  return useSyncExternalStore(subscribe, getSnapshot, serverSnapshot)
}

// The rating cutoffs in effect: fixed, or relative to the whole library (never the filtered list).
// Pages call it and pass the scale down by props, like `theme`. While data loads (no rows): fixed.
export function useRatingScale(): RatingScale {
  const mode = useRatingTiers()
  const data = readyData(useTvData())
  return mode === 'relative' ? relativeRatingScale(data) : FIXED_RATING_SCALE
}
