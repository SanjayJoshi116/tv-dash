import { memo, useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Empty, Table, Tag, type TableColumnsType } from 'antd'
import type { TvSeries, TvData } from '../types/series'
import type { RatingScale } from '../constants/colors'
import type { SortDir, SortKey } from '../types/filters'
import { FONT, VISUALLY_HIDDEN } from '../constants/layout'
import { StatusTag } from './StatusTag'
import { GenreTag } from './GenreTag'
import { showName } from '../utils/derive'
import { formatDuration } from '../utils/format'
import { SORT_VALUE, defaultSortDir, effectiveSortDir } from '../utils/showFilters'
import { prefetchShowDetail } from '../routes/pageLoaders'
import { useTheme } from '../ThemeContext'
import { PosterThumb } from './PosterThumb'
import { RatingBadge } from './RatingBadge'
import { HeartFilled } from '@ant-design/icons'
import type { PersonalData } from '../types/personal'
import { personalEntry } from '../utils/personal'
import { showPath } from '../routes/paths'

const MAX_GENRES = 3
// Wide content scrolls inside the table, never the page
const SCROLL = { x: 'max-content' } as const

type SortOrder = 'ascend' | 'descend'
const toOrder = (dir: SortDir): SortOrder => (dir === 'asc' ? 'ascend' : 'descend')

interface Props {
  // The current page of the filtered, sorted list (same rows as the grid)
  data: TvData
  sortBy: SortKey
  sortDir: SortDir | null
  // A sortable header was activated — stable callback (memo)
  onSortChange: (sortBy: SortKey, sortDir: SortDir) => void
  // Under the empty message (memoized node)
  emptyAction?: ReactNode
  // The user's personal entries (favorite / dropped marks next to the name)
  personal?: PersonalData
  // Rating cutoffs in effect (the page's useRatingScale())
  ratingScale: RatingScale
}

// Dense, sortable view of the Shows list. Sorting is controlled: the page sorts (one pipeline for
// both views), the headers only reflect / set Filters.sortBy + sortDir.
export const ShowTable = memo(function ShowTable({
  data,
  sortBy,
  sortDir,
  onSortChange,
  emptyAction,
  personal,
  ratingScale,
}: Props) {
  const theme = useTheme()

  const columns = useMemo<TableColumnsType<TvSeries>>(() => {
    const dir = effectiveSortDir(sortBy, sortDir)
    // Controlled sort for a column keyed by its SortKey; its default direction comes first, and
    // repeating it stops antd from cycling to "unsorted"
    const sortable = (key: SortKey) => {
      const first = toOrder(defaultSortDir(key))
      const second: SortOrder = first === 'ascend' ? 'descend' : 'ascend'
      return {
        key,
        sorter: true,
        sortOrder: sortBy === key ? toOrder(dir) : null,
        sortDirections: [first, second, first],
      }
    }
    return [
      {
        key: 'poster',
        title: '',
        width: 48,
        render: (_, s) => (
          <PosterThumb
            series={s}
            width={32}
            height={48}
            iconSize={14}
            bg={theme.posterFallbackBg}
            morph
          />
        ),
      },
      {
        ...sortable('name'),
        title: 'Name',
        render: (_, s) => {
          const mine = personal && personalEntry(personal, s.tvId)
          return (
            <>
              <Link
                to={showPath(s.tvId)}
                onMouseEnter={prefetchShowDetail}
                onFocus={prefetchShowDetail}
                style={{ fontWeight: 500 }}
              >
                {showName(s)}
                {/* The marks below are decorative; the link's name carries them */}
                {mine?.favorite && <span style={VISUALLY_HIDDEN}>, favorite</span>}
                {mine?.dropped && <span style={VISUALLY_HIDDEN}>, dropped</span>}
              </Link>
              {mine?.favorite && (
                <HeartFilled
                  aria-hidden="true"
                  className="show-row-favorite"
                  style={{ color: theme.star, marginLeft: 6 }}
                />
              )}
              {mine?.dropped && (
                <Tag aria-hidden="true" className="show-row-dropped" style={{ marginLeft: 6 }}>
                  Dropped
                </Tag>
              )}
            </>
          )
        },
      },
      {
        ...sortable('firstAirYear'),
        title: 'Year',
        align: 'right',
        render: (_, s) => s.firstAirYear ?? '–',
      },
      {
        ...sortable('voteAverage'),
        title: 'Rating',
        align: 'right',
        render: (_, s) =>
          s.voteAverage == null ? (
            '–'
          ) : (
            <RatingBadge value={s.voteAverage} theme={theme} scale={ratingScale} />
          ),
      },
      {
        ...sortable('myRating'),
        title: 'My rating',
        align: 'right',
        render: (_, s) => (personal && personalEntry(personal, s.tvId)?.myRating) ?? '–',
      },
      {
        ...sortable('progress'),
        title: 'Progress',
        align: 'right',
        render: (_, s) => {
          const share = SORT_VALUE.progress(s)
          return (
            <span style={{ whiteSpace: 'nowrap' }}>
              {s.episodesWatched} / {s.totalEpisodes} ·{' '}
              {share == null ? '–' : `${Math.round(share * 100)}%`}
            </span>
          )
        },
      },
      {
        ...sortable('totalRuntimeWatched'),
        title: 'Watch time',
        align: 'right',
        render: (_, s) => (
          <span style={{ whiteSpace: 'nowrap' }}>{formatDuration(s.totalRuntimeWatched)}</span>
        ),
      },
      {
        key: 'status',
        title: 'Status',
        render: (_, s) =>
          s.status ? <StatusTag status={s.status} plain style={{ margin: 0 }} /> : '–',
      },
      {
        key: 'genres',
        title: 'Genres',
        render: (_, s) =>
          s.genres.length ? (
            <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 4 }}>
              {s.genres.slice(0, MAX_GENRES).map((g) => (
                <GenreTag key={g} genre={g} />
              ))}
              {s.genres.length > MAX_GENRES && (
                <Tag style={{ fontSize: FONT.caption, margin: 0 }}>
                  +{s.genres.length - MAX_GENRES}
                </Tag>
              )}
            </span>
          ) : (
            '–'
          ),
      },
    ]
  }, [sortBy, sortDir, theme, personal, ratingScale])

  const locale = useMemo(
    () => ({ emptyText: <Empty description="No shows match your filters">{emptyAction}</Empty> }),
    [emptyAction]
  )

  return (
    <div id="shows-table">
      <Table<TvSeries>
        dataSource={data}
        columns={columns}
        rowKey="tvId"
        size="middle"
        pagination={false}
        scroll={SCROLL}
        showSorterTooltip={false}
        locale={locale}
        onChange={(_pagination, _filters, sorter) => {
          const s = Array.isArray(sorter) ? sorter[0] : sorter
          if (!s?.order || typeof s.columnKey !== 'string') return
          onSortChange(s.columnKey as SortKey, s.order === 'ascend' ? 'asc' : 'desc')
        }}
      />
    </div>
  )
})
