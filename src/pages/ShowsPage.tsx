import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import type { TvId } from '../types/series'
import { useSearchParams } from 'react-router-dom'
import { Button, Pagination, Segmented, Select, Typography } from 'antd'
import { AppstoreOutlined, TableOutlined } from '@ant-design/icons'
import { readyData, useSinceVisit, useTvData } from '../context/useTvDataContext'
import type { SinceVisitMark } from '../components/ShowCard'
import { usePersonal } from '../context/usePersonal'
import { useRatingScale } from '../hooks/useRatingScale'
import { FilterBar, type FilterChangeOptions } from '../components/FilterBar'
import { ShowGrid } from '../components/ShowGrid'
import { ShowTable } from '../components/ShowTable'
import { DataGate } from '../components/DataGate'
import { ShowsSkeleton } from '../components/skeletons/ShowsSkeleton'
import { FilterPresets, SaveViewButton } from '../components/FilterPresets'
import { addPreset, removePreset, type FilterPreset } from '../utils/filterPresets'
import { readSetting, writeSetting } from '../utils/settingsSchema'
import { useDebouncedSave } from '../hooks/useDebouncedSave'
import { SHOWS_SEARCH_ID, takeSearchFocusRequest } from '../utils/searchFocus'
import {
  buildFilterSets,
  buildSearchIndex,
  clearFilters,
  DEFAULT_FILTERS,
  facetCounts,
  filterAndSortShows,
  filtersToParams,
  hasActiveFilters,
  normalizeSortDir,
  type ShowsView,
  PAGE_SIZE_ALL,
  PAGE_SIZE_OPTIONS,
  type PageSize,
  sanitizeFilters,
  withShowParams,
} from '../utils/showFilters'
import { SECTION_GAP } from '../constants/layout'
import { exportFileName, toSeriesCsv } from '../utils/exportData'
import { downloadBlob } from '../utils/download'
import type { Filters, SortDir, SortKey } from '../types/filters'
import { countLabel, formatCount } from '../utils/format'
import { TIMING } from '../constants/motion'
import { useGo } from '../routes/useGo'
import { showPath } from '../routes/paths'
import { SEARCH_CODECS } from '../routes/search'

// Page sizes in the size select: the fixed sizes, then All (size=all — every match, windowed grid)
const SIZE_OPTIONS: { label: string; value: PageSize }[] = [
  ...PAGE_SIZE_OPTIONS.map((n) => ({ label: `${n} / page`, value: n })),
  { label: 'All', value: PAGE_SIZE_ALL },
]

const VIEW_OPTIONS = [
  { label: 'Grid', value: 'grid' as const, icon: <AppstoreOutlined /> },
  { label: 'Table', value: 'table' as const, icon: <TableOutlined /> },
]

// The URL is the source of truth for the view (filters, page, size — see showFilters.ts' codec).
// Saved filters only seed a URL without filter params, once per mount; they're read on mount and
// deliberately not subscribed to other tabs (subscribeSetting): a live update would overwrite
// what the user is typing here. Another tab's saved filters apply the next time this page mounts
// at a URL without filters; writeSetting merges, so our saves don't revert its other settings.
const loadFilters = (): Filters => readSetting('filters')

// The Shows codec (routes/search.ts): filters (null = none in the URL), page, size
const readUrl = (paramString: string) => SEARCH_CODECS.shows.parse(new URLSearchParams(paramString))

export function ShowsPage() {
  const tvData = useTvData()
  const data = readyData(tvData)
  const loading = tvData.status === 'loading'
  // Only a big file's first rows are in (progressive first paint): filters and the page are kept as
  // they are (values from later rows are not stale), no totals, no export
  const partial = tvData.status === 'ready' && tvData.partial === true
  const ratingScale = useRatingScale()
  const [searchParams, setSearchParams] = useSearchParams()
  const paramString = searchParams.toString()
  // Memoized on the string, so the filters object is stable for memos / useDeferredValue
  const url = useMemo(() => readUrl(paramString), [paramString])
  // Saved filters for a mount whose URL has none: used in render right away (no flash of the
  // unfiltered list) and written to the URL with replace by the canonical-URL effect below.
  // Once per mount: cleared as soon as the URL carries filters (the seed has been written, or the
  // user / a link set some), so a later empty URL — Reset, Shows clicked in the nav after paging —
  // means defaults, never the saved filters again.
  const [seed, setSeed] = useState<Filters | null>(() => (url.filters ? null : loadFilters()))
  const filters = url.filters ?? seed ?? DEFAULT_FILTERS
  const { page, size: pageSize } = url
  const urlHasFilters = url.filters != null
  useEffect(() => {
    // Idempotent (StrictMode-safe); the render-time "adjust state" pattern misbehaves here (CLAUDE.md)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (urlHasFilters) setSeed(null)
  }, [urlHasFilters])

  // `/` shortcut from another page: focus the search field once it exists (FilterBar renders only
  // after data has loaded). An effect, not autoFocus (jsx-a11y): this focus is user-requested.
  // The request is one-shot, so StrictMode's second effect run finds nothing to do.
  useEffect(() => {
    if (!loading && takeSearchFocusRequest()) document.getElementById(SHOWS_SEARCH_ID)?.focus()
  }, [loading])

  // Grid / Table: a saved preference (read once, saved at once — a single click, no debounce)
  const [view, setView] = useState<ShowsView>(() => readSetting('showsView'))
  const changeView = (v: ShowsView) => {
    setView(v)
    writeSetting('showsView', v)
  }

  // Saved views: read once per mount, saved at once on every change (not synced across tabs)
  const [presets, setPresets] = useState<FilterPreset[]>(() => readSetting('filterPresets'))
  const updatePresets = (next: FilterPreset[]) => {
    setPresets(next)
    writeSetting('filterPresets', next)
  }

  // Filters are saved 300ms after the last change; a pending save is flushed on unmount and pagehide
  const filtersSave = useDebouncedSave<Filters>(
    (f) => writeSetting('filters', f),
    TIMING.filtersSave
  )

  // Search typing replaces the history entry (FilterBar passes replace); every other change pushes,
  // so Back undoes it. Any filter change goes back to page 1; page / size are never saved.
  // Every change is flushSync: React Router navigates in a transition by default, and the next
  // change is built from the rendered filters — typing would snap the controlled search input back
  // between keystrokes (losing letters), and two quick changes (sort, then direction) would build
  // the second from the filters before the first, dropping it (React 19, v0.4.189).
  const handleFiltersChange = useCallback(
    (f: Filters, { replace = false }: FilterChangeOptions = {}) => {
      setSeed(null)
      setSearchParams((prev) => withShowParams(prev, filtersToParams(f, 1, pageSize)), {
        replace,
        flushSync: true,
      })
      filtersSave.schedule(f)
    },
    [setSearchParams, pageSize, filtersSave]
  )

  // The search's "Did you mean <name>?" suggestion, chosen with the keyboard (v0.4.129)
  const go = useGo()
  const openShow = useCallback(
    (tvId: TvId) => {
      go(showPath(tvId))
    },
    [go]
  )

  // Per-data sets / search index, so a keystroke doesn't rescan or re-lowercase every row
  const filterSets = useMemo(() => buildFilterSets(data), [data])
  // The shared per-data index (computed once per data array, not per Shows mount)
  const searchIndex = buildSearchIndex(data)

  // Drop saved genre/status values that no longer exist in the data (same object if none)
  const validFilters = useMemo(
    () => (partial ? filters : sanitizeFilters(filters, filterSets)),
    [partial, filters, filterSets]
  )

  const deferredFilters = useDeferredValue(validFilters)

  // The list reads marks only (Mine filter, My rating sort, card hearts) — stable while notes
  // change; the notes export reads the full entries at click time
  const { marks, entries, notesLoaded } = usePersonal()
  // "New since your last visit": the cards of those shows say so (the grid takes a stable Map)
  const sinceVisit = useSinceVisit()
  const sinceVisitMarks = useMemo(() => {
    if (!sinceVisit) return undefined
    const m = new Map<TvId, SinceVisitMark>()
    sinceVisit.added.forEach((id) => m.set(id, 'new'))
    sinceVisit.updated.forEach((id) => m.set(id, 'updated'))
    return m
  }, [sinceVisit])
  // `fuzzy`: the search matched nothing exactly, so these are close matches (typo-tolerant)
  const { shows: filtered, fuzzy } = useMemo(
    () => filterAndSortShows(data, deferredFilters, searchIndex, marks),
    [data, deferredFilters, searchIndex, marks]
  )
  // Option counts for FilterBar's facet Selects — same pipeline + deferred filters as the list, so
  // a count always agrees with it. Off on partial rows (no totals) and close matches (all 0)
  const counts = useMemo(
    () => (partial || fuzzy ? null : facetCounts(data, deferredFilters, searchIndex, marks)),
    [partial, fuzzy, data, deferredFilters, searchIndex, marks]
  )

  // Clamp page in-render when the list is shorter than the URL's page (bookmark, shrunk data).
  // size=all: one page (the URL never carries a page then)
  const showAll = pageSize === PAGE_SIZE_ALL
  const pageCount = showAll ? 1 : Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount)

  // Keep the URL canonical with replace (no history entry): seeds an empty URL from saved filters,
  // drops invalid values (unknown sort, bad page / size), stale genres / status (sanitized once
  // data loads) and an out-of-range page. Compared as strings, so it settles in one pass and
  // StrictMode's re-run is a no-op. The page is clamped only once data has loaded and the deferred
  // filters have caught up — otherwise a lagging `filtered` would clamp a valid page. Never after a
  // failed load (data is [] then): a bookmarked page must survive until Retry succeeds.
  const settled = tvData.status === 'ready' && !partial && deferredFilters === validFilters
  useEffect(() => {
    const ours = filtersToParams(validFilters, settled ? currentPage : page, pageSize)
    const canonical = withShowParams(new URLSearchParams(paramString), ours).toString()
    if (canonical !== paramString) setSearchParams(canonical, { replace: true })
  }, [paramString, validFilters, settled, currentPage, page, pageSize, setSearchParams])

  // Empty result with filters active → "Clear filters" (keeps the sort, pushes like Reset). Not for
  // an empty catalogue (nothing to clear). Memoized: ShowGrid is memo'd.
  const filtersActive = hasActiveFilters(validFilters)
  const { sortBy, sortDir } = validFilters
  const clearFiltersAction = useMemo(
    () =>
      filtersActive ? (
        <Button type="primary" onClick={() => handleFiltersChange(clearFilters(sortBy, sortDir))}>
          Clear filters
        </Button>
      ) : null,
    [filtersActive, sortBy, sortDir, handleFiltersChange]
  )

  // Table header sort → the same Filters sort (pushes, page 1, saved) — so menu and headers agree.
  // Reads the latest filters from a ref: a stable identity keeps ShowTable's memo through search
  // typing (validFilters changes per keystroke, the deferred table rows don't yet).
  const latestFiltersRef = useRef(validFilters)
  useEffect(() => {
    latestFiltersRef.current = validFilters
  })
  const handleSortChange = useCallback(
    (key: SortKey, dir: SortDir) =>
      handleFiltersChange({
        ...latestFiltersRef.current,
        sortBy: key,
        sortDir: normalizeSortDir(key, dir),
      }),
    [handleFiltersChange]
  )

  // Export: the whole filtered + sorted list (every page). Computed from the current filters at
  // click time — `filtered` follows the deferred filters and can still be the previous result
  const handleExport = (withNotes: boolean) =>
    downloadBlob(
      exportFileName(withNotes ? 'shows-notes' : 'shows', new Date()),
      'text/csv;charset=utf-8',
      toSeriesCsv(
        filterAndSortShows(data, validFilters, searchIndex, marks).shows,
        withNotes ? entries : undefined
      )
    )

  // Page / page size changes push, so Back returns to the previous page; a new size starts at page 1
  const handlePageChange = (p: number) =>
    setSearchParams((prev) => withShowParams(prev, filtersToParams(validFilters, p, pageSize)))
  const handleSizeChange = (size: PageSize) =>
    setSearchParams((prev) => withShowParams(prev, filtersToParams(validFilters, 1, size)))

  const paged = useMemo(
    () =>
      showAll ? filtered : filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filtered, currentPage, pageSize, showAll]
  )

  // Saved views. Applying one is like following a link: sanitized against the data, pushed, page 1
  const applyPreset = (preset: FilterPreset) =>
    handleFiltersChange(sanitizeFilters(preset.filters, filterSets))
  const savePreset = (name: string) => {
    const next = addPreset(presets, { name, filters: validFilters })
    if (!next) return false
    updatePresets(next)
    return true
  }
  // Something to save: a filter, or a sort other than the default
  const viewIsCustom =
    filtersActive || validFilters.sortBy !== DEFAULT_FILTERS.sortBy || validFilters.sortDir != null
  const saveViewAction = viewIsCustom ? (
    <SaveViewButton filters={validFilters} onSave={savePreset} count={presets.length} />
  ) : null

  // The URL hooks above stay outside the gate on purpose: they seed / canonicalize the URL while
  // the CSV is still loading, exactly as before DataGate (an inner component would wait for data)
  return (
    <DataGate state={tvData} fallback={<ShowsSkeleton />}>
      {(loaded) => (
        <>
          <FilterBar
            data={loaded}
            filters={validFilters}
            onChange={handleFiltersChange}
            resultCount={filtered.length}
            closeMatches={fuzzy}
            counts={counts}
            onExport={handleExport}
            hasPersonal={Object.keys(entries).length > 0}
            notesLoaded={notesLoaded}
            actions={saveViewAction}
            onOpenShow={openShow}
            partial={partial}
          />
          <FilterPresets
            presets={presets}
            onApply={applyPreset}
            onDelete={(name) => updatePresets(removePreset(presets, name))}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: -12,
              marginBottom: 12,
            }}
          >
            <Segmented
              id="shows-view"
              aria-label="View"
              value={view}
              onChange={changeView}
              options={VIEW_OPTIONS}
            />
          </div>
          {fuzzy && (
            <Typography.Text
              id="shows-close-matches"
              type="secondary"
              style={{ display: 'block', marginBottom: 12 }}
            >
              No exact matches for “{deferredFilters.search.trim()}” — showing close matches
            </Typography.Text>
          )}
          {view === 'table' ? (
            <ShowTable
              data={paged}
              personal={marks}
              sortBy={sortBy}
              sortDir={sortDir}
              onSortChange={handleSortChange}
              emptyAction={clearFiltersAction}
              ratingScale={ratingScale}
            />
          ) : (
            <ShowGrid
              data={paged}
              personal={marks}
              sinceVisit={sinceVisitMarks}
              emptyAction={clearFiltersAction}
              windowed={showAll}
              ratingScale={ratingScale}
            />
          )}
          {(filtered.length > PAGE_SIZE_OPTIONS[0] || showAll) && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 12,
                marginTop: SECTION_GAP,
              }}
            >
              {!showAll && (
                <Pagination
                  current={currentPage}
                  pageSize={pageSize}
                  total={filtered.length}
                  showSizeChanger={false}
                  showTotal={(total, range) =>
                    `${formatCount(range[0])}–${formatCount(range[1])} ${partial ? '· loading more…' : `of ${countLabel(total, ['show', 'shows'])}`}`
                  }
                  onChange={handlePageChange}
                />
              )}
              <Select<PageSize>
                id="shows-page-size"
                aria-label="Shows per page"
                value={pageSize}
                onChange={handleSizeChange}
                options={SIZE_OPTIONS}
                style={{ width: 120 }}
              />
            </div>
          )}
        </>
      )}
    </DataGate>
  )
}
