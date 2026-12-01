import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { TvSeries } from '../types/series'
import { parseSeriesCsv } from '../utils/parseSeriesCsv'
import { CSV_URL } from '../constants/paths'

const FETCH_TIMEOUT_MS = 10_000

// The CSV's text (HTTP errors thrown). Both the full load and the background refresh go through it.
async function fetchCsv(signal: AbortSignal, init?: RequestInit): Promise<string> {
  const r = await fetch(CSV_URL, { ...init, signal })
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${r.statusText}`)
  return r.text()
}

export function useTvData() {
  const [data, setData] = useState<TvSeries[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Skipped-row warnings from the last successful parse — surfaced as a banner by AppLayout
  const [warnings, setWarnings] = useState<string[]>([])
  // When the current data was loaded (ms since epoch) — the header's "Loaded 2 min ago"
  const [loadedAt, setLoadedAt] = useState<number | null>(null)
  // A background refresh is running (the header's spinning Refresh button)
  const [refreshing, setRefreshing] = useState(false)
  // The in-flight request's controller. A response is stale once this no longer points at
  // its own controller (superseded by refetch, or nulled on unmount) — replaces a separate
  // request-id counter, and StrictMode-safe since each effect run gets its own.
  const controllerRef = useRef<AbortController | null>(null)
  // Guards a retained `refetch` called after unmount — it would otherwise install a fresh
  // (non-stale) controller and set state on an unmounted component
  const mountedRef = useRef(false)
  // The running background refresh (stale when replaced / nulled); a second refresh while one runs
  // gets the same promise
  const refreshRef = useRef<{ controller: AbortController; promise: Promise<boolean> } | null>(null)
  // The text behind the current data: an unchanged CSV on refresh keeps the same `data` array, so no
  // data-keyed memo (derives, search index, suggestions) recomputes
  const lastTextRef = useRef<string | null>(null)

  // Parse + publish one loaded CSV (data, warnings and loadedAt together). A parse error throws before
  // anything is recorded, so a broken file is never remembered as "the current text" or "loaded".
  const apply = useCallback((text: string) => {
    if (text !== lastTextRef.current) {
      const { rows, warnings } = parseSeriesCsv(text)
      warnings.forEach(w => console.warn(w))
      lastTextRef.current = text
      setData(rows)
      setWarnings(warnings)
    }
    setLoadedAt(Date.now())
  }, [])

  const fetchData = useCallback(() => {
    if (!mountedRef.current) return
    controllerRef.current?.abort()
    // A full (re)load supersedes a background refresh
    refreshRef.current?.controller.abort()
    refreshRef.current = null
    const controller = new AbortController()
    controllerRef.current = controller
    const isStale = () => controllerRef.current !== controller

    setLoading(true)
    setError(null)

    let timedOut = false
    const timeoutId = setTimeout(() => { timedOut = true; controller.abort() }, FETCH_TIMEOUT_MS)

    fetchCsv(controller.signal)
      .then(text => {
        if (isStale()) return
        apply(text)
        setLoading(false)
      })
      .catch(err => {
        if (isStale()) return
        // One contract for every page: on error there is no data (no stale rows from a prior load)
        lastTextRef.current = null
        setData([])
        setWarnings([])
        setError(timedOut
          ? 'Request timed out. Check that tv_series.csv is in the public/ folder.'
          : err instanceof Error ? err.message : String(err))
        setLoading(false)
      })
      .finally(() => clearTimeout(timeoutId))
  }, [apply])

  // Background reload (header Refresh data): unlike refetch it never touches loading / error / data
  // until it succeeds — the page stays as it is, a failure keeps the current data (resolves false).
  // Resolves true once the new data, warnings and loadedAt are in. `no-store`: past the HTTP cache.
  const refresh = useCallback((): Promise<boolean> => {
    if (!mountedRef.current) return Promise.resolve(false)
    if (refreshRef.current) return refreshRef.current.promise
    const controller = new AbortController()
    const isStale = () => refreshRef.current?.controller !== controller || !mountedRef.current
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    setRefreshing(true)

    const promise = fetchCsv(controller.signal, { cache: 'no-store' })
      .then(text => {
        if (isStale()) return false
        apply(text)
        return true
      })
      .catch(() => false)
      .finally(() => {
        clearTimeout(timeoutId)
        if (refreshRef.current?.controller === controller) refreshRef.current = null
        if (mountedRef.current) setRefreshing(false)
      })
    refreshRef.current = { controller, promise }
    return promise
  }, [apply])

  useEffect(() => {
    mountedRef.current = true
    fetchData()
    return () => {
      mountedRef.current = false
      controllerRef.current?.abort()
      controllerRef.current = null
      refreshRef.current?.controller.abort()
      refreshRef.current = null
    }
  }, [fetchData])

  // Stable identity across re-renders, so TvDataProvider can pass it straight through as the context value
  return useMemo(
    () => ({ data, loading, error, warnings, refetch: fetchData, refresh, refreshing, loadedAt }),
    [data, loading, error, warnings, fetchData, refresh, refreshing, loadedAt]
  )
}
