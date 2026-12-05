// Boot source + runtime listener: a CSV opened from the operating system ("Open with → TV Dashboard")
// in the installed app. The manifest's file handler (vite.config.ts) opens `<base>?launch=file`; the
// browser then hands the file to `window.launchQueue` (Chromium's File Handling API, feature-detected
// and typed here). A launch at start wins over the remembered file; a launch into an open window opens
// the file there. Either way through openFile (followed: the handle comes with it). Internal to
// src/data (lint-fenced).
import { TIMING } from '../constants/motion'
import { waitUnlessAborted } from '../utils/retry'
import type { BootSource } from './bootSources'

// The query the manifest's file handler adds to the base (`action: './?launch=file'`)
const LAUNCH_PARAM = 'launch'
const LAUNCH_VALUE = 'file'

interface LaunchParams {
  readonly files: readonly FileSystemHandle[]
}
interface LaunchQueue {
  setConsumer: (consumer: (params: LaunchParams) => void) => void
}

const isFileHandle = (h: FileSystemHandle): h is FileSystemFileHandle => h.kind === 'file'

// The launches of this page. The first one is kept for boot until it's taken (or boot gives up
// waiting); after boot, every launch goes straight to `afterBoot`'s handler.
export interface LaunchInbox {
  // The file the page was launched with: resolves on the launch, or null after `ms` / an abort
  first: (ms: number, signal: AbortSignal) => Promise<FileSystemFileHandle | null>
  // Launches from now on (and one that arrived while nobody waited)
  afterBoot: (onLaunch: (handle: FileSystemFileHandle) => void) => void
}

// Null without the API (other browsers, a tab that isn't the installed app, tests)
export function listenForLaunches(): LaunchInbox | null {
  const queue = (globalThis as { launchQueue?: LaunchQueue }).launchQueue
  if (!queue) return null
  let buffered: FileSystemFileHandle | null = null
  let waiting: ((handle: FileSystemFileHandle) => void) | null = null
  let later: ((handle: FileSystemFileHandle) => void) | null = null
  queue.setConsumer((params) => {
    // One file at a time: the first CSV of a multi-file launch
    const handle = params.files.find(isFileHandle)
    if (!handle) return
    if (later) later(handle)
    else if (waiting) waiting(handle)
    else buffered = handle
  })
  // The launch that arrived while nobody waited, taken once
  const take = () => {
    const handle = buffered
    buffered = null
    return handle
  }
  return {
    first: (ms, signal) => {
      const handle = take()
      if (handle) return Promise.resolve(handle)
      return new Promise((resolve) => {
        const done = (handle: FileSystemFileHandle | null) => {
          waiting = null
          resolve(handle)
        }
        waiting = done
        void waitUnlessAborted(ms, signal).then(() => {
          if (waiting === done) done(null)
        })
      })
    },
    afterBoot: (onLaunch) => {
      later = onLaunch
      waiting = null
      const handle = take()
      if (handle) onLaunch(handle)
    },
  }
}

// Was this page opened by the manifest's file handler? Read once at start, and the query is removed
// (a reload or a shared link must not wait for a launch that never comes). Before React renders, so
// the router never sees it.
export function consumeLaunchParam(): boolean {
  if (typeof window === 'undefined') return false
  const url = new URL(window.location.href)
  if (url.searchParams.get(LAUNCH_PARAM) !== LAUNCH_VALUE) return false
  url.searchParams.delete(LAUNCH_PARAM)
  window.history.replaceState(window.history.state, '', url.href)
  return true
}

// Boot source: the launched file, when the page was opened with one. Not published (no launch after
// the wait, a file that can't be read or used — the last two announced) → the remembered file / the
// site's data as usual.
export const launchBoot: BootSource = {
  id: 'launch',
  tryBoot: async (ctx, signal) => {
    if (!ctx.run.launched || !ctx.launches) return false
    const handle = await ctx.launches.first(TIMING.launchWait, signal)
    if (signal.aborted) return true
    if (!handle) return false
    let file: File
    try {
      file = await handle.getFile()
    } catch {
      ctx.set({ launchFailed: { name: handle.name, reason: "it couldn't be read" } })
      return false
    }
    if (signal.aborted) return true
    // A user's open (a source choice — it starts a new epoch, so the walk stops here either way)
    const result = await ctx.local.openFile(file, handle)
    // Not usable: said why, and the boot goes on with the remembered file / the site's data
    if (result.status === 'failed')
      ctx.set({ launchFailed: { name: result.name, reason: result.reason } })
    return result.status === 'opened' || signal.aborted
  },
}
