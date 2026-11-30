import { useMemo, useState, type ReactNode } from 'react'
import { Badge, Button, Card, Col, Input, Row, Segmented, Select, Tag, Typography } from 'antd'
import { CloseCircleOutlined, DownloadOutlined, FilterOutlined, SortAscendingOutlined, SortDescendingOutlined } from '@ant-design/icons'
import type { TvSeries } from '../types/series'
import type { Filters } from '../types/filters'
import { RangeFilter, YearRangeFilter, formatRange, isYearSpan } from './RangeFilter'
import { languageName, uniqueGenres, uniqueNetworks, yearBounds } from '../utils/derive'
import { GENRE_MODE_OPTIONS, PROGRESS_LABELS, PROGRESS_OPTIONS, SECTION_GAP, SORT_OPTIONS, cardStyle, sortStatuses } from '../constants/ui'
import { useTheme } from '../ThemeContext'
import { SHOWS_SEARCH_ID } from '../utils/searchFocus'
import { RATING_SPAN, clearFilters, effectiveSortDir, extraFilterCount, hasActiveFilters, normalizeSortDir } from '../utils/showFilters'

const { Text } = Typography

const MORE_FILTERS_PANEL_ID = 'shows-more-filters-panel'

// replace: update the current history entry instead of adding one (search typing)
export interface FilterChangeOptions {
  replace?: boolean
}

interface Props {
  data: TvSeries[]
  filters: Filters
  onChange: (f: Filters, options?: FilterChangeOptions) => void
  resultCount: number
  // Downloads every matching show (all pages) as CSV; disabled at 0 results
  onExport: () => void
}

export function FilterBar({ data, filters, onChange, resultCount, onExport }: Props) {
  const genreOptions = useMemo(() => uniqueGenres(data).map(g => ({ label: g, value: g })), [data])
  // From the loaded data (like genres): no options that always give 0 results, and unknown
  // statuses stay selectable
  const statusOptions = useMemo(
    () => sortStatuses(data.map(s => s.status).filter(Boolean)).map(s => ({ label: s, value: s })),
    [data]
  )
  const languageOptions = useMemo(
    () => [...new Set(data.flatMap(s => (s.language != null ? [s.language] : [])))]
      .map(code => ({ label: languageName(code), value: code }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    [data]
  )
  const networkOptions = useMemo(() => uniqueNetworks(data).map(n => ({ label: n, value: n })), [data])
  const yearSpan = useMemo(() => yearBounds(data), [data])
  const theme = useTheme()

  const filtersActive = hasActiveFilters(filters)
  const sortDir = effectiveSortDir(filters.sortBy, filters.sortDir)
  const extraCount = extraFilterCount(filters)
  // Opens on mount when an extra filter is already active (link, saved filters); after that only
  // the toggle changes it. Not saved, not in the URL.
  const [moreOpen, setMoreOpen] = useState(() => extraCount > 0)

  // One removable chip per active filter value; closing one applies its patch. Keys: fixed names
  // have no ':', per-value keys are `<field>:<value>` — a CSV value can't collide with either
  const without = (list: string[], v: string) => list.filter(x => x !== v)
  const chips: { key: string; label: ReactNode; patch: Partial<Filters> }[] = [
    ...(filters.search ? [{ key: 'search', label: <>Search: &quot;{filters.search}&quot;</>, patch: { search: '' } }] : []),
    ...filters.genres.map(g => ({ key: `genre:${g}`, label: g, patch: { genres: without(filters.genres, g) } })),
    ...(filters.status ? [{ key: 'status', label: filters.status, patch: { status: '' } }] : []),
    ...(filters.progress !== 'all' ? [{ key: 'progress', label: PROGRESS_LABELS[filters.progress], patch: { progress: 'all' as const } }] : []),
    ...(filters.genreMode === 'any' && filters.genres.length ? [{ key: 'genreMode', label: 'Any genre', patch: { genreMode: 'all' as const } }] : []),
    ...(filters.rating ? [{ key: 'rating', label: `Rating ${formatRange(filters.rating, 1)}`, patch: { rating: null } }] : []),
    ...(filters.years ? [{ key: 'years', label: `Aired ${formatRange(filters.years, 0)}`, patch: { years: null } }] : []),
    ...filters.languages.map(l => ({ key: `lang:${l}`, label: languageName(l), patch: { languages: without(filters.languages, l) } })),
    ...filters.networks.map(n => ({ key: `network:${n}`, label: n, patch: { networks: without(filters.networks, n) } })),
  ]

  return (
    <Card
      size="small"
      style={{ marginBottom: SECTION_GAP, ...cardStyle(theme.isDark) }}
    >
    <Row gutter={[16, 16]}>
      {/* sm–xl: 12 / 12, then 8 / 8 / 8; xxl+: one row 6 / 6 / 4 / 4 / 4 (one row below xxl — e.g.
          1280px with the sidebar open — truncated the sort label) */}
      <Col xs={24} sm={12} xxl={6}>
        <Input.Search
          id={SHOWS_SEARCH_ID}
          name="search"
          placeholder="Search by title, person, genre, keyword…"
          aria-label="Search shows"
          value={filters.search}
          onChange={e => onChange({ ...filters, search: e.target.value }, { replace: true })}
          allowClear
        />
      </Col>
      <Col xs={24} sm={12} xxl={6}>
        <Select
          id="shows-genre-filter"
          mode="multiple"
          placeholder="Filter by genre"
          aria-label="Filter by genre"
          style={{ width: '100%' }}
          value={filters.genres}
          onChange={genres => onChange({ ...filters, genres })}
          options={genreOptions}
          maxTagCount="responsive"
          allowClear
        />
      </Col>
      <Col xs={24} sm={8} xxl={4}>
        <Select
          id="shows-status-filter"
          placeholder="Status"
          aria-label="Filter by status"
          style={{ width: '100%' }}
          value={filters.status || undefined}
          onChange={status => onChange({ ...filters, status: status ?? '' })}
          allowClear
          options={statusOptions}
        />
      </Col>
      <Col xs={24} sm={8} xxl={4}>
        <Select
          id="shows-progress-filter"
          placeholder="Progress"
          aria-label="Filter by progress"
          style={{ width: '100%' }}
          value={filters.progress === 'all' ? undefined : filters.progress}
          onChange={progress => onChange({ ...filters, progress: progress ?? 'all' })}
          allowClear
          options={PROGRESS_OPTIONS}
        />
      </Col>
      <Col xs={24} sm={8} xxl={4}>
        <div style={{ display: 'flex', gap: 8 }}>
          <Select
            id="shows-sort"
            aria-label="Sort shows by"
            style={{ flex: 1, minWidth: 0 }}
            value={filters.sortBy}
            // A new key starts in its own default direction
            onChange={sortBy => onChange({ ...filters, sortBy, sortDir: null })}
            options={SORT_OPTIONS}
          />
          <Button
            id="shows-sort-dir"
            aria-label={`Sort direction: ${sortDir === 'asc' ? 'ascending' : 'descending'}`}
            title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
            icon={sortDir === 'asc' ? <SortAscendingOutlined /> : <SortDescendingOutlined />}
            onClick={() => onChange({ ...filters, sortDir: normalizeSortDir(filters.sortBy, sortDir === 'asc' ? 'desc' : 'asc') })}
          />
        </div>
      </Col>
    </Row>

    {moreOpen && (
      <Row id={MORE_FILTERS_PANEL_ID} gutter={[16, 16]} style={{ marginTop: 16 }} align="bottom">
        <Col xs={24} md={12} xxl={6}>
          <RangeFilter
            id="shows-rating-filter"
            label="Rating"
            span={RATING_SPAN}
            value={filters.rating}
            step={0.1}
            digits={1}
            handleLabels={['Minimum rating', 'Maximum rating']}
            marks={[0, 5, 10]}
            onCommit={rating => onChange({ ...filters, rating })}
          />
        </Col>
        {isYearSpan(yearSpan) && (
          <Col xs={24} md={12} xxl={6}>
            <YearRangeFilter id="shows-year-filter" span={yearSpan} value={filters.years} onCommit={years => onChange({ ...filters, years })} />
          </Col>
        )}
        <Col xs={24} sm={12} xl={8} xxl={4}>
          <Select
            id="shows-language-filter"
            mode="multiple"
            placeholder="Language"
            aria-label="Filter by language"
            style={{ width: '100%' }}
            value={filters.languages}
            onChange={languages => onChange({ ...filters, languages })}
            options={languageOptions}
            optionFilterProp="label"
            maxTagCount="responsive"
            allowClear
          />
        </Col>
        <Col xs={24} sm={12} xl={8} xxl={4}>
          <Select
            id="shows-network-filter"
            mode="multiple"
            showSearch
            placeholder="Network"
            aria-label="Filter by network"
            style={{ width: '100%' }}
            value={filters.networks}
            onChange={networks => onChange({ ...filters, networks })}
            options={networkOptions}
            maxTagCount="responsive"
            allowClear
          />
        </Col>
        <Col xs={24} xl={8} xxl={4}>
          <Segmented
            id="shows-genre-mode"
            aria-label="Genre match"
            block
            size="middle"
            value={filters.genreMode}
            onChange={genreMode => onChange({ ...filters, genreMode })}
            options={GENRE_MODE_OPTIONS}
          />
        </Col>
      </Row>
    )}

    {/* Always shown: it carries the "More filters" toggle */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 14, paddingTop: 14, borderTop: `1px solid ${theme.borderColor}` }}>
        <Badge count={extraCount} size="small" color={theme.token.colorPrimary}>
          <Button
            id="shows-more-filters"
            size="small"
            icon={<FilterOutlined />}
            aria-expanded={moreOpen}
            aria-controls={MORE_FILTERS_PANEL_ID}
            aria-label={extraCount ? `More filters, ${extraCount} active` : 'More filters'}
            onClick={() => setMoreOpen(o => !o)}
          >
            More filters
          </Button>
        </Badge>
        <Text type="secondary" style={{ fontSize: 12 }}>{resultCount} of {data.length} shows</Text>
        <Button
          id="shows-export"
          size="small"
          icon={<DownloadOutlined />}
          disabled={resultCount === 0}
          aria-label={`Export ${resultCount} ${resultCount === 1 ? 'show' : 'shows'} as CSV`}
          onClick={onExport}
        >
          Export CSV
        </Button>

        {chips.map(c => (
          <Tag key={c.key} closable onClose={() => onChange({ ...filters, ...c.patch })} style={{ margin: 0 }}>
            {c.label}
          </Tag>
        ))}

        {filtersActive && (
          <Button
            type="link"
            size="small"
            icon={<CloseCircleOutlined />}
            onClick={() => onChange(clearFilters(filters.sortBy, filters.sortDir))}
            style={{ padding: 0, marginLeft: 'auto' }}
          >
            Reset filters
          </Button>
        )}
      </div>
    </Card>
  )
}
