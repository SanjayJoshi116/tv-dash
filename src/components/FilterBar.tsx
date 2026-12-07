import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  AutoComplete,
  Badge,
  Button,
  Card,
  Col,
  Drawer,
  Dropdown,
  Grid,
  Input,
  Row,
  Segmented,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd'
import {
  CloseCircleOutlined,
  DownOutlined,
  DownloadOutlined,
  FilterOutlined,
  SortAscendingOutlined,
  SortDescendingOutlined,
} from '@ant-design/icons'
import type { TvData, TvId } from '../types/series'
import type { Filters } from '../types/filters'
import { RangeFilter, YearRangeFilter, formatRange, isYearSpan } from './RangeFilter'
import { ShowLink } from './ShowLink'
import { languageName, showName, uniqueGenres, uniqueNetworks, yearBounds } from '../utils/derive'
import {
  GENRE_MODE_OPTIONS,
  MINE_LABELS,
  MINE_OPTIONS,
  PROGRESS_LABELS,
  PROGRESS_OPTIONS,
  SORT_OPTIONS,
} from '../constants/labels'
import { FONT, SECTION_GAP, cardStyle, GUTTER } from '../constants/layout'
import { sortStatuses } from '../constants/colors'
import { useTheme } from '../ThemeContext'
import { useSuspendShortcuts } from '../hooks/useShortcutsSuspended'
import { SHOWS_SEARCH_ID } from '../utils/searchFocus'
import { countLabel, formatCount } from '../utils/format'
import { buildSuggestionIndex, suggest } from '../utils/suggestions'
import {
  RATING_SPAN,
  activeFilterCount,
  clearFilters,
  effectiveSortDir,
  extraFilterCount,
  hasActiveFilters,
  normalizeSortDir,
  searchActive,
  type FacetCounts,
} from '../utils/showFilters'

const { Text } = Typography

const MORE_FILTERS_PANEL_ID = 'shows-more-filters-panel'

// A facet Select's dropdown option with its count ("Drama · 42"); 0 is dimmed, never disabled (a
// selected option must stay removable). With a search active a 0 shows no number (picking it may
// still list close matches, the typo fallback). No counts → no prop (the plain label). The
// option's `label` stays the plain name, so chips and the a11y list read as before. Spread onto
// the Select
function countedOptions(counts: ReadonlyMap<string, number> | undefined, searching: boolean) {
  if (!counts) return {}
  return {
    optionRender: (option: { label?: ReactNode; value?: string | number | null }) => {
      const n = option.value != null ? (counts.get(String(option.value)) ?? 0) : 0
      if (n === 0 && searching) return option.label
      const text = (
        <>
          {option.label} · {formatCount(n)}
        </>
      )
      return n === 0 ? <Text type="secondary">{text}</Text> : text
    },
  }
}

// replace: update the current history entry instead of adding one (search typing)
export interface FilterChangeOptions {
  replace?: boolean
}

interface Props {
  data: TvData
  filters: Filters
  onChange: (f: Filters, options?: FilterChangeOptions) => void
  resultCount: number
  // The results are close matches (the search matched nothing exactly) — the count says so
  closeMatches?: boolean
  // Downloads every matching show (all pages) as CSV; disabled at 0 results and while partial
  // withNotes: add the user's own marks (personal data) as extra columns
  onExport: (withNotes: boolean) => void
  // Whether there are personal entries to export (else "with my notes" is disabled)
  hasPersonal?: boolean
  // Notes come from IndexedDB after the first paint: until then a notes export would have blank Notes cells
  notesLoaded?: boolean
  // Extra buttons in the count / export row (ShowsPage: Save view)
  actions?: ReactNode
  // Opens a show (the "Did you mean <name>?" suggestion chosen with the keyboard; a click follows
  // its link). Without it, no "Did you mean" is offered
  onOpenShow?: ((tvId: TvId) => void) | undefined
  // Only a big file's first rows are in (progressive first paint): no library total, no export yet
  partial?: boolean
  // How many shows each genre / status / language / network option would match (facetCounts);
  // null / absent = no counts (partial rows, close matches)
  counts?: FacetCounts | null
}

export function FilterBar({
  data,
  filters,
  onChange,
  resultCount,
  closeMatches = false,
  onExport,
  hasPersonal = false,
  notesLoaded = true,
  actions,
  onOpenShow,
  partial = false,
  counts = null,
}: Props) {
  // A 0 count under a search shows no number (countedOptions)
  const searching = searchActive(filters)
  const genreOptions = useMemo(
    () => uniqueGenres(data).map((g) => ({ label: g, value: g })),
    [data]
  )
  // From the loaded data (like genres): no options that always give 0 results, and unknown
  // statuses stay selectable
  const statusOptions = useMemo(
    () =>
      sortStatuses(data.map((s) => s.status).filter(Boolean)).map((s) => ({ label: s, value: s })),
    [data]
  )
  const languageOptions = useMemo(
    () =>
      [...new Set(data.flatMap((s) => (s.language != null ? [s.language] : [])))]
        .map((code) => ({ label: languageName(code), value: code }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [data]
  )
  const networkOptions = useMemo(
    () => uniqueNetworks(data).map((n) => ({ label: n, value: n })),
    [data]
  )
  const yearSpan = useMemo(() => yearBounds(data), [data])
  // Search suggestions (show names, actors, creators) from 2 characters; text only
  const suggestionIndex = useMemo(() => buildSuggestionIndex(data), [data])
  const suggestions = useMemo(
    () =>
      filters.search.trim().length < 2
        ? null
        : suggest(suggestionIndex, filters.search, { perGroup: 4 }),
    [suggestionIndex, filters.search]
  )
  const didYouMean = onOpenShow ? (suggestions?.didYouMean ?? null) : null
  const dymLabel = didYouMean ? `Did you mean ${showName(didYouMean)}?` : null
  // The option's value: readable (rc-select's hidden a11y list reads it out) and never search text
  // (the trailing NUL can't be typed), so choosing it opens the show instead of filling the field
  const dymValue = dymLabel && `${dymLabel}\u0000`
  const searchOptions = useMemo(() => {
    if (!suggestions) return []
    const group = (label: string, options: { key: string; value: string }[]) =>
      options.length ? [{ label, options: options.map((o) => ({ ...o, label: o.value })) }] : []
    return [
      ...group(
        'Shows',
        suggestions.shows.map((s) => ({ key: `show-${s.tvId}`, value: showName(s) }))
      ),
      ...group(
        'Actors',
        suggestions.actors.map((name) => ({ key: `actor-${name}`, value: name }))
      ),
      ...group(
        'Creators',
        suggestions.creators.map((name) => ({ key: `creator-${name}`, value: name }))
      ),
      // A typo (nothing matched), after the other groups (v0.4.129): a link to the show. A click
      // follows the link (stopPropagation: the option isn't also "selected"); the link fills the
      // option (its padding moved onto the link — antd's default 5px 12px), so every click lands on
      // it. Enter on the active option goes through onSelect, which opens the show only when the
      // arrow keys made it active (v0.4.132)
      ...(didYouMean && dymLabel && dymValue
        ? [
            {
              key: `did-you-mean-${didYouMean.tvId}`,
              value: dymValue,
              style: { paddingTop: 0, paddingInline: 0, paddingBottom: 0 },
              label: (
                <ShowLink
                  tvId={didYouMean.tvId}
                  ariaLabel={dymLabel}
                  onClick={(e) => e.stopPropagation()}
                  style={{ display: 'block', paddingTop: 5, paddingInline: 12, paddingBottom: 5 }}
                >
                  Did you mean <strong>{showName(didYouMean)}</strong>?
                </ShowLink>
              ),
            },
          ]
        : []),
    ]
  }, [suggestions, didYouMean, dymLabel, dymValue])
  // Whether the arrow keys last moved rc-select's active option (not the pointer, which activates the
  // option under a moving mouse; not typing, which resets it). Enter opens the "Did you mean" show only
  // then — with the pointer merely resting there, Enter keeps the search (v0.4.132)
  const arrowed = useRef(false)
  const theme = useTheme()

  const filtersActive = hasActiveFilters(filters)
  const sortDir = effectiveSortDir(filters.sortBy, filters.sortDir)
  const extraCount = extraFilterCount(filters)
  // Opens on mount when an extra filter is already active (link, saved filters); after that only
  // the toggle changes it. Not saved, not in the URL.
  const [moreOpen, setMoreOpen] = useState(() => extraCount > 0)
  // Phones (below sm): search + a Filters button; every other control lives in a bottom drawer.
  // `sm === false`, not `!sm`: the first render has no breakpoints yet (desktop layout until known).
  const screens = Grid.useBreakpoint()
  const phone = screens.sm === false
  const [drawerOpen, setDrawerOpen] = useState(false)
  useSuspendShortcuts(phone && drawerOpen)
  // Leaving phone width closes it — otherwise rotating back would reopen it untouched. Plain effect
  // (StrictMode-safe idempotent reset; see CLAUDE.md on set-state-in-effect)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!phone) setDrawerOpen(false)
  }, [phone])
  // The Filters button's count: every active filter but the search (the field is right there)
  const drawerCount = activeFilterCount(filters) - (searchActive(filters) ? 1 : 0)

  // One removable chip per active filter value; closing one applies its patch. Keys: fixed names
  // have no ':', per-value keys are `<field>:<value>` — a CSV value can't collide with either
  const without = <T,>(list: readonly T[], v: T) => list.filter((x) => x !== v)
  const chips: { key: string; label: ReactNode; patch: Partial<Filters> }[] = [
    ...(searchActive(filters)
      ? [{ key: 'search', label: <>Search: &quot;{filters.search}&quot;</>, patch: { search: '' } }]
      : []),
    ...filters.genres.map((g) => ({
      key: `genre:${g}`,
      label: g,
      patch: { genres: without(filters.genres, g) },
    })),
    ...filters.statuses.map((s) => ({
      key: `status:${s}`,
      label: s,
      patch: { statuses: without(filters.statuses, s) },
    })),
    ...(filters.progress !== 'all'
      ? [
          {
            key: 'progress',
            label: PROGRESS_LABELS[filters.progress],
            patch: { progress: 'all' as const },
          },
        ]
      : []),
    ...(filters.genreMode === 'any' && filters.genres.length
      ? [{ key: 'genreMode', label: 'Any genre', patch: { genreMode: 'all' as const } }]
      : []),
    ...(filters.rating
      ? [
          {
            key: 'rating',
            label: `Rating ${formatRange(filters.rating, 1)}`,
            patch: { rating: null },
          },
        ]
      : []),
    ...(filters.years
      ? [{ key: 'years', label: `Aired ${formatRange(filters.years, 0)}`, patch: { years: null } }]
      : []),
    ...filters.languages.map((l) => ({
      key: `lang:${l}`,
      label: languageName(l),
      patch: { languages: without(filters.languages, l) },
    })),
    ...filters.networks.map((n) => ({
      key: `network:${n}`,
      label: n,
      patch: { networks: without(filters.networks, n) },
    })),
    ...(filters.mine
      ? [{ key: 'mine', label: MINE_LABELS[filters.mine], patch: { mine: null } }]
      : []),
  ]

  // Each control once; the layout (desktop row / panel, or the phone drawer) places them, and only
  // one layout renders at a time — ids stay unique
  const searchEl = (
    // AutoComplete owns value / onChange (typing and picking a suggestion both land in onChange)
    // and puts its id on the inner input; we filter the options ourselves
    <AutoComplete
      id={SHOWS_SEARCH_ID}
      aria-label="Search shows"
      value={filters.search}
      options={searchOptions}
      filterOption={false}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') arrowed.current = true
      }}
      popupRender={(menu) => (
        <div
          onMouseMove={() => {
            arrowed.current = false
          }}
        >
          {menu}
        </div>
      )}
      onChange={(value) => {
        if (value === dymValue) return
        arrowed.current = false
        onChange({ ...filters, search: value ?? '' }, { replace: true })
      }}
      onSelect={(value) => {
        if (didYouMean && value === dymValue && arrowed.current) onOpenShow?.(didYouMean.tvId)
      }}
      style={{ width: '100%' }}
    >
      <Input.Search
        name="search"
        placeholder="Search by title, person, genre, keyword…"
        allowClear
      />
    </AutoComplete>
  )
  const genreEl = (
    <Select
      id="shows-genre-filter"
      mode="multiple"
      placeholder="Filter by genre"
      aria-label="Filter by genre"
      style={{ width: '100%' }}
      value={filters.genres}
      onChange={(genres) => onChange({ ...filters, genres })}
      options={genreOptions}
      {...countedOptions(counts?.genres, searching)}
      maxTagCount="responsive"
      allowClear
    />
  )
  const statusEl = (
    <Select
      id="shows-status-filter"
      mode="multiple"
      placeholder="Status"
      aria-label="Filter by status"
      style={{ width: '100%' }}
      value={filters.statuses}
      onChange={(statuses) => onChange({ ...filters, statuses })}
      allowClear
      options={statusOptions}
      {...countedOptions(counts?.statuses, searching)}
      maxTagCount="responsive"
    />
  )
  const progressEl = (
    <Select
      id="shows-progress-filter"
      placeholder="Progress"
      aria-label="Filter by progress"
      style={{ width: '100%' }}
      value={filters.progress === 'all' ? undefined : filters.progress}
      onChange={(progress) => onChange({ ...filters, progress: progress ?? 'all' })}
      allowClear
      options={PROGRESS_OPTIONS}
    />
  )
  const sortEl = (
    <div style={{ display: 'flex', gap: 8 }}>
      <Select
        id="shows-sort"
        aria-label="Sort shows by"
        style={{ flex: 1, minWidth: 0 }}
        value={filters.sortBy}
        // A new key starts in its own default direction
        onChange={(sortBy) => onChange({ ...filters, sortBy, sortDir: null })}
        options={SORT_OPTIONS}
      />
      <Button
        id="shows-sort-dir"
        aria-label={`Sort direction: ${sortDir === 'asc' ? 'ascending' : 'descending'}`}
        title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
        icon={sortDir === 'asc' ? <SortAscendingOutlined /> : <SortDescendingOutlined />}
        onClick={() =>
          onChange({
            ...filters,
            sortDir: normalizeSortDir(filters.sortBy, sortDir === 'asc' ? 'desc' : 'asc'),
          })
        }
      />
    </div>
  )
  const ratingEl = (
    <RangeFilter
      id="shows-rating-filter"
      label="Rating"
      span={RATING_SPAN}
      value={filters.rating}
      step={0.1}
      digits={1}
      handleLabels={['Minimum rating', 'Maximum rating']}
      marks={[0, 5, 10]}
      onCommit={(rating) => onChange({ ...filters, rating })}
    />
  )
  const yearEl = isYearSpan(yearSpan) ? (
    <YearRangeFilter
      id="shows-year-filter"
      span={yearSpan}
      value={filters.years}
      onCommit={(years) => onChange({ ...filters, years })}
    />
  ) : null
  const languageEl = (
    <Select
      id="shows-language-filter"
      mode="multiple"
      placeholder="Language"
      aria-label="Filter by language"
      style={{ width: '100%' }}
      value={filters.languages}
      onChange={(languages) => onChange({ ...filters, languages })}
      options={languageOptions}
      {...countedOptions(counts?.languages, searching)}
      optionFilterProp="label"
      maxTagCount="responsive"
      allowClear
    />
  )
  const networkEl = (
    <Select
      id="shows-network-filter"
      mode="multiple"
      showSearch
      placeholder="Network"
      aria-label="Filter by network"
      style={{ width: '100%' }}
      value={filters.networks}
      onChange={(networks) => onChange({ ...filters, networks })}
      options={networkOptions}
      {...countedOptions(counts?.networks, searching)}
      maxTagCount="responsive"
      allowClear
    />
  )
  const mineEl = (
    <Select
      id="shows-mine-filter"
      placeholder="Mine"
      aria-label="Filter by your own marks"
      style={{ width: '100%' }}
      value={filters.mine ?? undefined}
      onChange={(mine) => onChange({ ...filters, mine: mine ?? null })}
      allowClear
      options={MINE_OPTIONS}
    />
  )
  const genreModeEl = (
    <Segmented
      id="shows-genre-mode"
      aria-label="Genre match"
      block
      size="middle"
      value={filters.genreMode}
      onChange={(genreMode) => onChange({ ...filters, genreMode })}
      options={GENRE_MODE_OPTIONS}
    />
  )

  const countText = partial
    ? `${formatCount(resultCount)} so far · loading more…`
    : closeMatches
      ? countLabel(resultCount, ['close match', 'close matches'])
      : `${formatCount(resultCount)} of ${countLabel(data.length, ['show', 'shows'])}`
  // Nothing to export, or not the whole library yet
  const exportOff = resultCount === 0 || partial
  const resultShows = countLabel(resultCount, ['show', 'shows'])
  // Polite live region: the new count is announced after a filter change (from the deferred
  // result, so once typing settles), focus stays where it is
  const countEl = (
    <span id="shows-result-count" aria-live="polite" aria-atomic="true">
      <Text type="secondary" style={{ fontSize: FONT.small }}>
        {countText}
      </Text>
    </span>
  )
  // Main action = the plain export; the menu adds the personal columns
  const exportEl = (
    <Space.Compact size="small">
      <Button
        id="shows-export"
        size="small"
        icon={<DownloadOutlined />}
        disabled={exportOff}
        aria-label={`Export ${resultShows} as CSV`}
        onClick={() => onExport(false)}
      >
        Export CSV
      </Button>
      <Dropdown
        trigger={['click']}
        disabled={exportOff}
        menu={{
          items: [
            {
              key: 'notes',
              label: (
                <span id="shows-export-notes">
                  {notesLoaded ? 'Export CSV with my notes' : 'Loading notes…'}
                </span>
              ),
              disabled: !notesLoaded || !hasPersonal,
            },
          ],
          onClick: () => onExport(true),
        }}
      >
        <Button
          id="shows-export-more"
          size="small"
          icon={<DownOutlined />}
          disabled={exportOff}
          aria-label="More export options"
        />
      </Dropdown>
    </Space.Compact>
  )
  const chipsEl = chips.map((c) => (
    <Tag
      key={c.key}
      closable
      onClose={() => onChange({ ...filters, ...c.patch })}
      style={{ margin: 0 }}
    >
      {c.label}
    </Tag>
  ))
  const resetEl = filtersActive && (
    <Button
      type="link"
      size="small"
      icon={<CloseCircleOutlined />}
      onClick={() => onChange(clearFilters(filters.sortBy, filters.sortDir))}
      style={{ padding: 0, marginLeft: 'auto' }}
    >
      Reset filters
    </Button>
  )
  // The count / export / actions / chips / reset row, shared by both layouts
  const rowTail = (
    <>
      {countEl}
      {exportEl}
      {actions}
      {chipsEl}
      {resetEl}
    </>
  )
  const rowStyle = {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTop: `1px solid ${theme.borderColor}`,
  } as const

  if (phone) {
    const labelled = (label: string, el: ReactNode) => (
      <div>
        <Text type="secondary" style={{ display: 'block', fontSize: FONT.small, marginBottom: 4 }}>
          {label}
        </Text>
        {el}
      </div>
    )
    return (
      <Card size="small" style={{ marginBottom: SECTION_GAP, ...cardStyle(theme) }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>{searchEl}</div>
          <Button
            id="shows-filters-button"
            icon={<FilterOutlined />}
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            {drawerCount ? `Filters (${drawerCount})` : 'Filters'}
          </Button>
        </div>
        <div style={rowStyle}>{rowTail}</div>
        <Drawer
          id="shows-filters-drawer"
          title="Filters"
          placement="bottom"
          height="85vh"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          extra={
            <Text type="secondary" style={{ fontSize: FONT.small }}>
              {countText}
            </Text>
          }
        >
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {labelled('Genres', genreEl)}
            {labelled('Genre match', genreModeEl)}
            {labelled('Status', statusEl)}
            {labelled('Progress', progressEl)}
            {labelled('Sort', sortEl)}
            {ratingEl}
            {yearEl}
            {labelled('Language', languageEl)}
            {labelled('Network', networkEl)}
            {labelled('Mine', mineEl)}
            <Button block type="primary" onClick={() => setDrawerOpen(false)}>
              Show {resultShows}
            </Button>
          </Space>
        </Drawer>
      </Card>
    )
  }

  return (
    <Card size="small" style={{ marginBottom: SECTION_GAP, ...cardStyle(theme) }}>
      <Row gutter={GUTTER.outer}>
        {/* sm–xl: 12 / 12, then 8 / 8 / 8; xxl+: one row 6 / 6 / 4 / 4 / 4 (one row below xxl — e.g.
            1280px with the sidebar open — truncated the sort label) */}
        <Col xs={24} sm={12} xxl={6}>
          {searchEl}
        </Col>
        <Col xs={24} sm={12} xxl={6}>
          {genreEl}
        </Col>
        <Col xs={24} sm={8} xxl={4}>
          {statusEl}
        </Col>
        <Col xs={24} sm={8} xxl={4}>
          {progressEl}
        </Col>
        <Col xs={24} sm={8} xxl={4}>
          {sortEl}
        </Col>
      </Row>

      {moreOpen && (
        <Row
          id={MORE_FILTERS_PANEL_ID}
          gutter={GUTTER.outer}
          style={{ marginTop: 16 }}
          align="bottom"
        >
          <Col xs={24} md={12} xxl={6}>
            {ratingEl}
          </Col>
          {yearEl && (
            <Col xs={24} md={12} xxl={6}>
              {yearEl}
            </Col>
          )}
          <Col xs={24} sm={12} xl={8} xxl={4}>
            {languageEl}
          </Col>
          <Col xs={24} sm={12} xl={8} xxl={4}>
            {networkEl}
          </Col>
          <Col xs={24} sm={12} xl={8} xxl={4}>
            {mineEl}
          </Col>
          <Col xs={24} xl={8} xxl={4}>
            {genreModeEl}
          </Col>
        </Row>
      )}

      {/* Always shown: it carries the "More filters" toggle */}
      <div style={rowStyle}>
        <Badge count={extraCount} size="small" color={theme.token.colorPrimary}>
          <Button
            id="shows-more-filters"
            size="small"
            icon={<FilterOutlined />}
            aria-expanded={moreOpen}
            aria-controls={MORE_FILTERS_PANEL_ID}
            aria-label={extraCount ? `More filters, ${extraCount} active` : 'More filters'}
            onClick={() => setMoreOpen((o) => !o)}
          >
            More filters
          </Button>
        </Badge>
        {rowTail}
      </div>
    </Card>
  )
}
