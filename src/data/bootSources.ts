// The store's boot as an ordered list of sources: start() walks BOOT_SOURCES until one publishes (or
// is superseded). A new source (paste, OS open, …) is one more entry, without touching the others.
// Internal to src/data (lint-fenced).
import type { SavedCsv } from '../utils/csvCache'
import type { FetchTiming } from '../utils/loadTiming'
import type { StoreContext } from './storeContext'
import type { LocalSource } from './localSource'
import { demoBoot } from './demoSource'
import { localBoot } from './localSource'
import { launchBoot, type LaunchInbox } from './launchSource'

// What one boot's sources share: the remembered-file boot reads the saved site copy in the same
// IndexedDB transaction (readBoot) and leaves it here for the site boot, with the timer of that read
// `launched`: the page was opened by the manifest's file handler (launchSource.ts)
export interface BootRun {
  site?: Promise<SavedCsv | null>
  read?: () => FetchTiming
  launched?: boolean
}

export interface BootContext extends StoreContext {
  run: BootRun
  local: LocalSource
  // This page's OS launches (null without the File Handling API)
  launches: LaunchInbox | null
  // The site's CSV: the saved copy first, else the full load (tvDataStore.ts)
  startSite: (
    signal: AbortSignal,
    saved?: Promise<SavedCsv | null>,
    savedRead?: () => FetchTiming
  ) => Promise<void>
}

// `tryBoot`: true once this source published, failed for good (an error shown) or was superseded
// (`signal` aborted — the walk stops either way); false to let the next source try
export interface BootSource {
  id: string
  tryBoot: (ctx: BootContext, signal: AbortSignal) => Promise<boolean>
}

// The site's CSV: always last, always answers (data or an error)
export const siteBoot: BootSource = {
  id: 'site',
  tryBoot: async (ctx, signal) => {
    // Without a remembered file the saved copy was read with it; after one that no longer parses it
    // wasn't — startSite reads it now
    await ctx.startSite(signal, ctx.run.site, ctx.run.read)
    return true
  },
}

// Dev demo set (`?data=demo`) → a file opened from the OS → the remembered local file → the site's CSV
export const BOOT_SOURCES: readonly BootSource[] = [demoBoot, launchBoot, localBoot, siteBoot]
