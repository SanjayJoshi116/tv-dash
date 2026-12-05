// The TV data store's local-file source: opening a CSV from disk, the followed file (re-read on tab
// return / when it changes, reconnect after a reload), the remembered file at boot. Owns the file
// handle, its modification time and the newest open's controller; everything published goes through
// the store's context (storeContext.ts). Internal to src/data (lint-fenced).
import type { ParseResult } from '../utils/parseCsvAsync'
import { CSV_URL } from '../constants/paths'
import type { LocalPhase, LocalRefreshResult, OpenFileResult } from '../context/useTvDataContext'
import {
  deleteLocalSource,
  readBoot,
  readRecentFile,
  rememberLocalFile,
  type RememberedFile,
} from '../utils/csvCache'
import { isCsvFile } from '../utils/dataSourceEvents'
import { errorMessage } from '../utils/errorMessage'
import { fetchTimer, now, type FetchTiming, type Timed } from '../utils/loadTiming'
import { anySignal } from '../utils/retry'
import { observeFile } from '../utils/fileObserver'
import { TIMING } from '../constants/motion'
import { parseTimed, type Fields, type PublishTiming, type StoreContext } from './storeContext'
import type { BootSource } from './bootSources'
import { isFollowing, transition, type SourceEvent } from './sourcePhase'

// A local file bigger than this is refused before it's read
export const MAX_LOCAL_CSV_BYTES = 20 * 1024 * 1024

export interface LocalSource {
  // `handle`: the file on disk (File System Access API) — the source is then followed
  openFile: (file: File, handle?: FileSystemFileHandle) => Promise<OpenFileResult>
  refreshLocal: () => Promise<LocalRefreshResult>
  reconnect: () => Promise<LocalRefreshResult>
  // Publish an opened file (a source choice) and remember it — also a held re-read loaded anyway
  commitOpen: (
    file: File,
    handle: FileSystemFileHandle | undefined,
    parsed: ParseResult,
    timing: PublishTiming,
    background: boolean
  ) => Promise<OpenFileResult>
  // Open an entry of the Recent list (inside a click: a kept handle asks for permission again)
  openRecent: (id: number) => Promise<OpenFileResult>
  // A stored copy of a file, opened as the user's own choice (Undo of "Use the site's data")
  openStored: (entry: RememberedFile) => Promise<OpenFileResult>
  // Parse + publish the remembered file (boot, or another tab's file accepted here)
  loadRemembered: (
    local: RememberedFile,
    signal: AbortSignal,
    read: FetchTiming
  ) => Promise<boolean>
  // No followed file any more (back to the site's data, a remembered file that no longer parses)
  clearHandle: () => void
  // Remember the followed file now; the returned function puts it back
  keepHandle: () => () => void
  // A source choice: what the user declined this visit no longer applies
  resetRejected: () => void
  // "Keep current" on a held re-read: this modification time isn't asked about again
  rejectHeld: (file: File) => void
  // Watch the followed file while it is the source (called on every source change)
  syncObserver: () => void
  // An open in flight resolves as overtaken; the watch stops
  dispose: () => void
}

export function createLocalSource(ctx: StoreContext): LocalSource {
  // The followed local file on disk and its modification time when last read
  let handle: FileSystemFileHandle | null = null
  let lastModified: number | null = null
  // The shrink guard: the followed file's modification time the user declined this visit
  let rejectedModified: number | null = null
  // The newest openFile's own controller (aborted by the next open: newer open wins). The newest open
  // also owns `opening` / `openProgress`.
  let openController: AbortController | null = null
  // Live follow: the handle being watched for changes (FileSystemObserver, where it exists) and how
  // to stop. Follows the source: on while a followed file is the source, off otherwise
  let observed: FileSystemFileHandle | null = null
  let stopObserving: (() => void) | null = null

  // The followed file's state changes (its phase); the source (and its epoch) stays the same
  const followEvent = (event: SourceEvent) =>
    ctx.set({ source: transition(ctx.fields().source, event) })

  // Watch the followed file while it is the source (re-read on change, debounced — the same path as
  // a tab return); stop for any other source / follow state. A re-read publishes a new source object
  // for the same handle: the observation simply continues.
  const syncObserver = () => {
    const src = ctx.fields().source
    // (set() never runs after dispose, so this never restarts a watch)
    const want = isFollowing(src) ? handle : null
    if (want === observed) return
    stopObserving?.()
    stopObserving = null
    observed = want
    if (want)
      stopObserving = observeFile(
        want,
        () => void ctx.track(refreshLocal()),
        TIMING.fileObserveDebounce
      )
  }

  // Parse + publish the remembered local file (boot, or another tab's file accepted here). Read access
  // to a remembered handle usually has to be granted again after a reload (asked while the file
  // parses). The rows and their source publish as one change: in between, the site would look like
  // the source (refresh / switch would act on it). Resolves false when superseded; a parse error
  // throws (nothing published).
  const loadRemembered = (local: RememberedFile, signal: AbortSignal, read: FetchTiming) => {
    // The parse failed: apply stops waiting for `source`, and the caller restores / clears the
    // handle — this step must not set it after that
    let abandoned = false
    const source = (async (): Promise<Partial<Fields>> => {
      let phase: LocalPhase = 'ready'
      if (local.handle) {
        const state = await local.handle
          .queryPermission?.({ mode: 'read' })
          .catch(() => 'prompt' as const)
        phase = state === 'granted' || state === undefined ? 'following' : 'needs-permission'
      }
      // Superseded meanwhile: `handle` is the new choice's now (apply then drops the rows); or the
      // parse failed (nothing is published)
      if (signal.aborted || abandoned) return {}
      // Before the publish: setting the source starts watching `handle` (syncObserver)
      handle = local.handle ?? null
      lastModified = local.lastModified ?? null
      return {
        source: {
          kind: 'local',
          phase,
          name: local.name,
          size: local.size,
          openedAt: local.openedAt,
        },
        error: null,
        loading: false,
      }
    })()
    // A remembered Blob (v0.4.94) is read only where it's parsed; older entries hold the text
    return ctx
      .apply(local.content, 'local', local.openedAt, signal, read, source)
      .catch((err: unknown) => {
        abandoned = true
        throw err
      })
  }

  // Open a CSV from disk: read in the browser only, same parser + warnings. On success the data is
  // replaced in place (status ready, no skeleton) and the file is remembered; any failure leaves the
  // current data and source untouched.
  // `background`: a followed file's re-read (refreshLocal) — it never overtakes an open in flight
  // (the user's newer choice wins; the re-read is moot once that file replaces this one)
  // `needsPermission`: a handle we may not read yet (a Recent entry whose permission wasn't granted
  // again) — published as `needs-permission` (Reconnect), from the stored copy
  const openFileAs = async (
    file: File,
    fileHandle: FileSystemFileHandle | undefined,
    background: boolean,
    needsPermission = false
  ): Promise<OpenFileResult> => {
    const fail = (reason: string): OpenFileResult => ({ status: 'failed', name: file.name, reason })
    const overtaken = (): OpenFileResult => ({ status: 'superseded', name: file.name })
    if (!ctx.running() || (background && openController)) return overtaken()
    if (file.size > MAX_LOCAL_CSV_BYTES) return fail('it is larger than 20 MB')
    if (!isCsvFile(file)) return fail('it is not a CSV file')
    // The user may switch source (the epoch) or open another file (the next open aborts this one's
    // controller) while this one is read / parsed
    openController?.abort()
    const mine = new AbortController()
    openController = mine
    const linked = anySignal(ctx.epochSignal(), mine.signal)
    const superseded = () => linked.signal.aborted
    // The newest open owns `opening` / `openProgress`: a newer open (or dispose) aborts `mine`
    const latest = () => !mine.signal.aborted
    ctx.set({ opening: true, openProgress: null })
    try {
      // The File goes to the parser as is: read there (in the worker for a big file — no text copy of
      // it on the main thread), so the read time is part of the parse time (no separate fetch time)
      const textTime: FetchTiming = { start: now(), ms: 0 }
      let timed: Timed<ParseResult>
      try {
        timed = await parseTimed(file, {
          // A newer open / a source choice / dispose stops the parse itself (its worker too)
          signal: linked.signal,
          onProgress: (percent) => {
            if (latest()) ctx.set({ openProgress: { name: file.name, percent } })
          },
        })
      } catch (err) {
        return superseded() ? overtaken() : fail(errorMessage(err))
      }
      const { result: parsed, parseMs, worker } = timed
      if (superseded()) return overtaken()
      const timing: PublishTiming = { fetch: textTime, parseMs, worker, bytes: file.size }
      // A re-read that would shrink the library a lot waits for the user (never their own open)
      if (
        background &&
        ctx.holdIfShrinks(
          { kind: 'local', file, handle: fileHandle, parsed, timing, signal: ctx.epochSignal() },
          file.name,
          parsed
        )
      )
        return { status: 'held', name: file.name }
      return await commitOpen(file, fileHandle, parsed, timing, background, needsPermission)
    } catch (err) {
      return fail(errorMessage(err))
    } finally {
      linked.dispose()
      // (dispose() clears them itself; set() ignores a disposed store)
      if (latest()) {
        openController = null
        ctx.set({ opening: false, openProgress: null })
      }
    }
  }

  // Publish an opened file (a source choice) and remember it
  const commitOpen = async (
    file: File,
    fileHandle: FileSystemFileHandle | undefined,
    parsed: ParseResult,
    timing: PublishTiming,
    background: boolean,
    needsPermission = false
  ): Promise<OpenFileResult> => {
    // A source choice: supersedes any boot / load / refresh of the site's CSV, so a late answer
    // can't replace the file
    const chosen = ctx.chooseSource()
    // The site's text isn't current any more (and needn't stay in memory while the file is in use)
    ctx.resource.forget()
    const openedAt = Date.now()
    handle = fileHandle ?? null
    lastModified = file.lastModified
    // A user's open replaces the data; a re-read of the followed file changes it
    ctx.markReplacement(!background)
    // Data, source and status in one change
    ctx.publish(parsed, 'local', openedAt, timing, {
      error: null,
      loading: false,
      // The user's own choice answers another tab's offer
      ...(!background && { sourceOffer: null }),
      source: {
        kind: 'local',
        phase: !fileHandle ? 'ready' : needsPermission ? 'needs-permission' : 'following',
        name: file.name,
        size: file.size,
        openedAt,
      },
    })
    // Skipped once another source was chosen (its own write / delete is queued after this one)
    const remembered = await ctx.queueLocal(() =>
      rememberLocalFile(
        file,
        { openedAt },
        { ...(fileHandle ? { handle: fileHandle } : {}), signal: chosen }
      )
    )
    // Other tabs may switch to it too — once they can read it back. A followed file's re-read isn't
    // announced: it's no new choice (two tabs following different files would offer back and forth)
    if (remembered && !background)
      ctx.announce({ v: 1, type: 'local-opened', name: file.name, openedAt })
    // (rememberLocalFile also put it at the top of the Recent list)
    if (remembered) ctx.recentChanged()
    return {
      status: 'opened',
      name: file.name,
      shows: parsed.rows.length,
      remembered,
    }
  }

  // Re-read the followed file when it changed on disk (by modification time) — the same rules as
  // opening it. No permission (e.g. after a reload) → 'needs-permission' until reconnect().
  const refreshLocal = async (): Promise<LocalRefreshResult> => {
    const src = ctx.fields().source
    const h = handle
    if (!ctx.running() || !isFollowing(src) || !h) return { kind: 'skipped' }
    // The user may switch source (or open another file) while we wait — then this check is moot.
    // (A phase change of the same file — e.g. reconnect() — is not a source choice.)
    const signal = ctx.epochSignal()
    const superseded = () => signal.aborted
    const state = await h.queryPermission?.({ mode: 'read' }).catch(() => 'prompt' as const)
    if (superseded()) return { kind: 'skipped' }
    if (state !== undefined && state !== 'granted') {
      followEvent('permission-needed')
      return { kind: 'skipped' }
    }
    let file: File
    try {
      file = await h.getFile()
    } catch {
      if (superseded()) return { kind: 'skipped' }
      // Moved / deleted / renamed: keep the copy, stop following
      followEvent('follow-lost')
      return { kind: 'unavailable', reason: 'it was moved or deleted' }
    }
    if (superseded()) return { kind: 'skipped' }
    // Unchanged, declined this visit, or already waiting for an answer
    const held = ctx.held()
    if (
      file.lastModified === lastModified ||
      file.lastModified === rejectedModified ||
      (held?.kind === 'local' && held.file.lastModified === file.lastModified)
    )
      return { kind: 'unchanged' }
    const result = await openFileAs(file, h, true)
    // Overtaken by the user's own choice meanwhile: this background re-read is moot
    return result.status === 'superseded' ? { kind: 'skipped' } : { kind: 'opened', result }
  }

  // A stored copy (a Recent entry, or the file "Use the site's data" just left — its Undo), opened as
  // the user's own choice. With a kept handle the file on disk is read (and followed) once read access
  // is granted again; refused → the stored copy, waiting for Reconnect; the file moved / deleted →
  // the stored copy, not followed
  const openStored = async (entry: RememberedFile): Promise<OpenFileResult> => {
    const stored = () =>
      new File([entry.content], entry.name, {
        type: 'text/csv',
        lastModified: entry.lastModified ?? entry.openedAt,
      })
    const h = entry.handle
    if (!h) return openFileAs(stored(), undefined, false)
    const state = await h.requestPermission?.({ mode: 'read' }).catch(() => 'denied' as const)
    if (state !== undefined && state !== 'granted') return openFileAs(stored(), h, false, true)
    let file: File
    try {
      file = await h.getFile()
    } catch {
      return openFileAs(stored(), undefined, false)
    }
    return openFileAs(file, h, false)
  }

  const openRecent = async (id: number): Promise<OpenFileResult> => {
    const entry = await readRecentFile(id)
    if (!entry) return { status: 'failed', name: 'that file', reason: 'it is no longer in Recent' }
    return openStored(entry)
  }

  const reconnect = async (): Promise<LocalRefreshResult> => {
    const src = ctx.fields().source
    const h = handle
    if (src.kind !== 'local' || !h) return { kind: 'skipped' }
    const signal = ctx.epochSignal()
    const state = await h.requestPermission?.({ mode: 'read' }).catch(() => 'denied' as const)
    if (signal.aborted) return { kind: 'skipped' }
    if (state !== undefined && state !== 'granted')
      return { kind: 'unavailable', reason: 'permission was not granted' }
    followEvent('reconnected')
    return refreshLocal()
  }

  return {
    openFile: (file, fileHandle) => openFileAs(file, fileHandle, false),
    refreshLocal,
    reconnect,
    commitOpen,
    openRecent,
    openStored,
    loadRemembered,
    clearHandle: () => {
      handle = null
      lastModified = null
    },
    keepHandle: () => {
      const kept = { handle, lastModified }
      return () => {
        ;({ handle, lastModified } = kept)
      }
    },
    resetRejected: () => {
      rejectedModified = null
    },
    rejectHeld: (file) => {
      rejectedModified = file.lastModified
    },
    syncObserver,
    dispose: () => {
      openController?.abort()
      stopObserving?.()
      stopObserving = null
      observed = null
    },
  }
}

// Boot source: the remembered local file. One IndexedDB transaction reads it and, only without one,
// the saved site copy — left on the boot's run for the site boot.
export const localBoot: BootSource = {
  id: 'local',
  tryBoot: async (ctx, signal) => {
    const reads = fetchTimer()
    ctx.run.read = reads
    const boot = await readBoot(CSV_URL)
    const { local } = boot
    // A remembered record that can't be read back would fail every boot: forget it
    if (boot.localUnreadable) void ctx.queueLocal(deleteLocalSource)
    if (signal.aborted) return true
    if (!local) {
      ctx.run.site = Promise.resolve(boot.site)
      return false
    }
    try {
      await ctx.local.loadRemembered(local, signal, reads())
      return true
    } catch {
      ctx.local.clearHandle()
      // No longer readable (e.g. the parser got stricter): forget it, use the site's data
      void ctx.queueLocal(deleteLocalSource)
      return false
    }
  },
}
