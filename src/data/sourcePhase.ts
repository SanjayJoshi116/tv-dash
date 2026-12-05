// The data source's phase as one table: every phase change of the source in use goes through
// transition(). A pair that makes no sense (a local file's check failing, a site event on the demo
// set) returns the source unchanged — the same object, so nothing is published for it. Choosing
// another source isn't a transition: that publishes a new source object (SITE, a local file, demo).
// Internal to src/data (lint-fenced); the phase types are in context/useTvDataContext.ts.
import type { DataSource, LocalPhase, SitePhase } from '../context/useTvDataContext'

export const SOURCE_EVENTS = [
  // Site: a full load starts (Retry) / succeeds / fails
  'load-start',
  'load-ok',
  'load-failed',
  // Site: the saved copy is shown; the server's check of it answers with its data / fails; or
  // answers with a text the user declined this visit (the data shown is still not the server's)
  'boot-cached',
  'check-ok',
  'check-failed',
  'check-declined',
  // Local: the followed file can't be read without asking again / is gone / is readable again
  'permission-needed',
  'follow-lost',
  'reconnected',
] as const
export type SourceEvent = (typeof SOURCE_EVENTS)[number]

// The next site phase, or null when the event doesn't apply
function nextSitePhase(phase: SitePhase, event: SourceEvent): SitePhase | null {
  switch (event) {
    case 'load-start':
      return 'booting'
    case 'load-ok':
      return 'fresh'
    case 'load-failed':
      return phase === 'booting' ? 'failed' : null
    case 'boot-cached':
      return phase === 'booting' ? 'cached-checking' : null
    case 'check-ok':
      return phase === 'cached-checking' || phase === 'stale' || phase === 'fresh' ? 'fresh' : null
    case 'check-failed':
      // Only the unconfirmed saved copy says so: fresh data stays fresh after a failed refresh
      return phase === 'cached-checking' || phase === 'stale' ? 'stale' : null
    case 'check-declined':
      // The server answered (no longer "couldn't check"), but the data shown is still the saved copy
      return phase === 'stale' ? 'cached-checking' : null
    case 'permission-needed':
    case 'follow-lost':
    case 'reconnected':
      return null
  }
}

function nextLocalPhase(phase: LocalPhase, event: SourceEvent): LocalPhase | null {
  switch (event) {
    case 'permission-needed':
      return phase === 'following' ? 'needs-permission' : null
    case 'follow-lost':
      return phase === 'following' || phase === 'needs-permission' ? 'ready' : null
    case 'reconnected':
      // Also a copy whose handle is still known (a moved file put back)
      return phase === 'needs-permission' || phase === 'ready' ? 'following' : null
    case 'load-start':
    case 'load-ok':
    case 'load-failed':
    case 'boot-cached':
    case 'check-ok':
    case 'check-failed':
    case 'check-declined':
      return null
  }
}

export function transition<S extends DataSource>(source: S, event: SourceEvent): S
export function transition(source: DataSource, event: SourceEvent): DataSource {
  switch (source.kind) {
    case 'site': {
      const phase = nextSitePhase(source.phase, event)
      return phase === null || phase === source.phase ? source : { ...source, phase }
    }
    case 'local': {
      const phase = nextLocalPhase(source.phase, event)
      return phase === null || phase === source.phase ? source : { ...source, phase }
    }
    case 'demo':
      return source
  }
}

// Derived, for the shell and the store's own decisions
// The saved copy from a previous visit is shown, not confirmed by the server ("New since your last
// visit" is computed against it; a failed check flags it)
export const showsSavedCopy = (source: DataSource) =>
  source.kind === 'site' && (source.phase === 'cached-checking' || source.phase === 'stale')
// A followed file the browser lets us re-read (re-read on tab return / when it changes)
export const isFollowing = (source: DataSource) =>
  source.kind === 'local' && source.phase === 'following'
