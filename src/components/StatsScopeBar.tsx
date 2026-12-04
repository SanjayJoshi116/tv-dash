import { useMemo } from 'react'
import { Badge, Button, Card, Col, Popover, Row, Segmented, Select } from 'antd'
import { FilterOutlined } from '@ant-design/icons'
import type { TvData } from '../types/series'
import { uniqueGenres, yearBounds } from '../utils/derive'
import { GENRE_MODE_OPTIONS, PROGRESS_OPTIONS } from '../constants/labels'
import { SECTION_GAP, cardStyle, GUTTER } from '../constants/layout'
import { sortStatuses } from '../constants/colors'
import { useTheme } from '../ThemeContext'
import { activeFilterCount, scopeFilters, type Scope } from '../utils/showFilters'
import { YearRangeFilter, isYearSpan } from './RangeFilter'
import { useBreakpoints } from '../hooks/useBreakpoints'

interface Props {
  // The whole library — options come from it, not from the scoped subset, so a scope can widen
  data: TvData
  scope: Scope
  onChange: (scope: Scope) => void
}

// Statistics scope controls: genres (+ All / Any), status, progress, first-air years. Inline from
// `md` up; below it, one "Scope" button opening the same controls in a Popover.
export function StatsScopeBar({ data, scope, onChange }: Props) {
  const theme = useTheme()
  const screens = useBreakpoints()
  const genreOptions = useMemo(
    () => uniqueGenres(data).map((g) => ({ label: g, value: g })),
    [data]
  )
  const statusOptions = useMemo(
    () =>
      sortStatuses(data.map((s) => s.status).filter(Boolean)).map((s) => ({ label: s, value: s })),
    [data]
  )
  const yearSpan = useMemo(() => yearBounds(data), [data])
  const inline = screens.md

  const controls = (
    <Row
      gutter={GUTTER.outer}
      align="bottom"
      style={inline ? undefined : { width: 'min(320px, 80vw)' }}
    >
      <Col xs={24} md={12} xl={7}>
        <Select
          id="stats-scope-genre"
          mode="multiple"
          placeholder="Scope by genre"
          aria-label="Scope by genre"
          style={{ width: '100%' }}
          value={scope.genres}
          onChange={(genres) => onChange({ ...scope, genres })}
          options={genreOptions}
          maxTagCount="responsive"
          allowClear
        />
      </Col>
      <Col xs={24} md={12} xl={4}>
        <Segmented
          id="stats-scope-genre-mode"
          aria-label="Genre match"
          block
          value={scope.genreMode}
          onChange={(genreMode) => onChange({ ...scope, genreMode })}
          options={GENRE_MODE_OPTIONS}
        />
      </Col>
      <Col xs={24} md={8} xl={4}>
        <Select
          id="stats-scope-status"
          mode="multiple"
          placeholder="Status"
          aria-label="Scope by status"
          style={{ width: '100%' }}
          value={scope.statuses}
          onChange={(statuses) => onChange({ ...scope, statuses })}
          options={statusOptions}
          maxTagCount="responsive"
          allowClear
        />
      </Col>
      <Col xs={24} md={8} xl={4}>
        <Select
          id="stats-scope-progress"
          placeholder="Progress"
          aria-label="Scope by progress"
          style={{ width: '100%' }}
          value={scope.progress === 'all' ? undefined : scope.progress}
          onChange={(progress) => onChange({ ...scope, progress: progress ?? 'all' })}
          options={PROGRESS_OPTIONS}
          allowClear
        />
      </Col>
      {isYearSpan(yearSpan) && (
        <Col xs={24} md={8} xl={5}>
          <YearRangeFilter
            id="stats-scope-years"
            span={yearSpan}
            value={scope.years}
            onCommit={(years) => onChange({ ...scope, years })}
          />
        </Col>
      )}
    </Row>
  )

  if (inline) {
    return (
      <Card size="small" style={{ marginBottom: SECTION_GAP, ...cardStyle(theme) }}>
        {controls}
      </Card>
    )
  }

  const count = activeFilterCount(scopeFilters(scope))
  return (
    <div style={{ marginBottom: SECTION_GAP }}>
      <Popover trigger="click" placement="bottomLeft" content={controls}>
        <Badge count={count} size="small" color={theme.token.colorPrimary}>
          <Button
            id="stats-scope-toggle"
            icon={<FilterOutlined />}
            aria-label={count ? `Scope, ${count} active` : 'Scope'}
          >
            Scope
          </Button>
        </Badge>
      </Popover>
    </div>
  )
}
