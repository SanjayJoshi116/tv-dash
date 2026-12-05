// The store's transition log: the last few data-loading steps (what ran, how it ended, how long it
// took, the source it ran on) in a fixed-size ring buffer, for a bug report ("Copy diagnostics" in the
// Data panel) and, with `?debug=store` (or in development), the console. Privacy by construction: an
// entry holds no names, IDs or row data — the source is reduced to its kind, phase and a file
// extension, the rest is numbers and fixed words. formatDiagnostics() is the one place text is made.
// Internal to src/data (lint-fenced).
import type { DataSource } from '../context/useTvDataContext'
import { now, type LoadTiming } from '../utils/loadTiming'
import { formatLoadTiming } from '../utils/format'

// A source as the log names it: never a file name, at most its extension (`.csv`)
export interface SourceSummary {
  kind: DataSource['kind']
  phase: string
  ext?: string
}

export interface StoreLogEntry {
  // The source choice it ran under (display only — staleness is the epoch's signal, never this)
  epoch: number
  // When it ended (ms on the performance clock)
  at: number
  // What ran: boot:<source>, open, recent, site, undo, refresh, load, reread, reconnect, publish, …
  action: string
  // How it ended: a fixed word (published, unchanged, failed:network, held, superseded, …)
  outcome: string
  // How long it took (null when not timed)
  ms: number | null
  source: SourceSummary
  // Sizes: the text's length, the rows / warnings published
  bytes?: number
  rows?: number
  warnings?: number
}

export type StoreLogInput = Omit<StoreLogEntry, 'epoch' | 'at' | 'source' | 'ms'> & {
  ms?: number | null
}

// A file name's extension, if it looks like one (`.csv`); anything else is dropped
export function extensionOf(name: string): string | undefined {
  const m = /\.([a-z0-9]{1,8})$/i.exec(name)
  return m?.[1] ? `.${m[1].toLowerCase()}` : undefined
}

export function summarizeSource(source: DataSource): SourceSummary {
  if (source.kind !== 'local') return { kind: source.kind, phase: source.phase }
  const ext = extensionOf(source.name)
  return { kind: 'local', phase: source.phase, ...(ext !== undefined && { ext }) }
}

export interface StoreLog {
  // Record a step (stamped with the current epoch, the time and `source`)
  log: (entry: StoreLogInput, source: DataSource) => void
  // A source choice: the display epoch moves on
  nextEpoch: () => void
  // Oldest first
  entries: () => StoreLogEntry[]
}

export interface StoreLogOptions {
  capacity?: number
  // Also write each entry to the console (console.debug)
  echo?: boolean
}

export function createStoreLog({ capacity = 50, echo = false }: StoreLogOptions = {}): StoreLog {
  const ring: StoreLogEntry[] = []
  // The next slot to write once the ring is full
  let next = 0
  let epoch = 0
  return {
    log: (input, source) => {
      const entry: StoreLogEntry = {
        ...input,
        ms: input.ms ?? null,
        epoch,
        at: now(),
        source: summarizeSource(source),
      }
      if (ring.length < capacity) ring.push(entry)
      else {
        ring[next] = entry
        next = (next + 1) % capacity
      }
      if (echo) console.debug(`[tvdash store] ${formatEntry(entry)}`)
    },
    nextEpoch: () => {
      epoch += 1
    },
    entries: () => [...ring.slice(next), ...ring.slice(0, next)],
  }
}

// `?debug=store` in the address (read once, when the store is created): echo the log to the console
export function debugStoreFlag(): boolean {
  return (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug') === 'store'
  )
}

const ms = (v: number | null) => (v === null ? '–' : `${Math.round(v)} ms`)

const sourceText = (s: SourceSummary) => `${s.kind}${s.ext ?? ''}/${s.phase}`

function formatEntry(e: StoreLogEntry): string {
  const sizes = [
    e.rows !== undefined ? `rows ${e.rows}` : '',
    e.warnings !== undefined ? `warnings ${e.warnings}` : '',
    e.bytes !== undefined ? `bytes ${e.bytes}` : '',
  ].filter(Boolean)
  return [
    `#${e.epoch}`,
    `t+${Math.round(e.at)}`,
    e.action,
    e.outcome,
    ms(e.ms),
    sourceText(e.source),
    ...sizes,
  ].join(' · ')
}

export interface DiagnosticsInput {
  version: string
  browser: string
  source: DataSource
  loadTiming: LoadTiming | null
  entries: readonly StoreLogEntry[]
}

// The diagnostics as plain lines: version, browser, source, the last load's timing, the log
export function formatDiagnostics({
  version,
  browser,
  source,
  loadTiming,
  entries,
}: DiagnosticsInput): string {
  const lines = [
    `TV Dashboard ${version}`,
    `Browser: ${browser}`,
    `Source: ${sourceText(summarizeSource(source))}`,
    loadTiming
      ? `Last load: ${loadTiming.origin} · ${formatLoadTiming(loadTiming)}`
      : 'Last load: none',
    `Steps (${entries.length}, oldest first):`,
    ...entries.map((e) => `  ${formatEntry(e)}`),
  ]
  return lines.join('\n')
}
