import { useMemo, useState } from 'react'
import { Button, Empty, Modal, Segmented, Space, Typography } from 'antd'
import { BulbOutlined, ReloadOutlined, HeartFilled } from '@ant-design/icons'
import type { TvSeries, TvData, TvId } from '../../types/series'
import type { Theme } from '../../types/theme'
import { showName, showAccessibleName } from '../../utils/derive'
import { countLabel, formatCount, formatDuration } from '../../utils/format'
import { GenreTag } from '../../components/GenreTag'
import type { RatingScale } from '../../constants/colors'
import { RatingBadge } from '../../components/RatingBadge'
import { minutesLeft, progressOf } from '../../utils/progress'
import {
  DEFAULT_PICKER_OPTIONS,
  normalizePickerOptions,
  pickerCandidates,
  pickerChipPool,
  pickerGenres,
  pickerMean,
  pickerPool,
  pickWeighted,
  withPickerMode,
  type PickerMode,
  type IsFavorite,
  type PickerOptions,
} from '../../utils/picker'
import { useSuspendShortcuts } from '../../hooks/useShortcutsSuspended'
import { PosterThumb } from '../../components/PosterThumb'
import { FONT } from '../../constants/layout'
import { PICKER_BUDGET_OPTIONS, PICKER_BUDGET_OPTIONS_NARROW } from '../../constants/labels'
import { useBreakpoints } from '../../hooks/useBreakpoints'
import type { Go } from '../../routes/useGo'
import { showPath } from '../../routes/paths'

const { Text, Title } = Typography

const MODE_OPTIONS: { label: string; value: PickerMode }[] = [
  { label: 'Either', value: 'either' },
  { label: 'Continue', value: 'continue' },
  { label: 'Start new', value: 'start' },
]

interface LauncherProps {
  data: TvData
  theme: Theme
  ratingScale: RatingScale
  go: Go
  // The user's favorites (personal data): weighted up, "Favorites only" toggle — stable callback
  isFavorite?: IsFavorite
  // Some unfinished shows were left out because they're dropped (the "nothing left" message says so)
  hasDropped?: boolean
}

const noFavorites: IsFavorite = () => false

// The Dashboard's "What should I watch?" button + dialog. Owns the open state, so opening /
// closing re-renders only this, not the whole Dashboard.
export function WatchPickerLauncher(props: LauncherProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button id="open-watch-picker" icon={<BulbOutlined />} onClick={() => setOpen(true)}>
        What should I watch?
      </Button>
      <WatchPicker open={open} onClose={() => setOpen(false)} {...props} />
    </>
  )
}

interface Props extends LauncherProps {
  open: boolean
  onClose: () => void
}

// "What should I watch?" dialog. Global / page shortcuts are suspended while it's open (so `g s`
// can't navigate behind it); antd handles Escape, the focus trap and focus return. The body is
// destroyed on close, so every open starts with fresh restrictions and a fresh pick.
export function WatchPicker({
  open,
  onClose,
  data,
  theme,
  ratingScale,
  go,
  isFavorite = noFavorites,
  hasDropped = false,
}: Props) {
  useSuspendShortcuts(open)
  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="What should I watch?"
      footer={null}
      destroyOnHidden
      width={480}
    >
      <PickerBody
        data={data}
        theme={theme}
        ratingScale={ratingScale}
        isFavorite={isFavorite}
        hasDropped={hasDropped}
        onOpenShow={(tvId) => {
          onClose()
          go(showPath(tvId))
        }}
      />
    </Modal>
  )
}

function PickerBody({
  data,
  theme,
  ratingScale,
  isFavorite,
  hasDropped,
  onOpenShow,
}: {
  data: TvData
  theme: Theme
  ratingScale: RatingScale
  isFavorite: IsFavorite
  hasDropped: boolean
  onOpenShow: (tvId: TvId) => void
}) {
  const mean = useMemo(() => pickerMean(data), [data])
  const narrow = useBreakpoints().xs === true
  const [chosen, setOptions] = useState<PickerOptions>(DEFAULT_PICKER_OPTIONS)
  // Favorites change live (another tab): what's in effect is always something the dialog shows
  const options = useMemo(
    () => normalizePickerOptions(data, chosen, isFavorite),
    [data, chosen, isFavorite]
  )
  // The first pick happens on open (state initializer — one draw per open, not per render)
  const [current, setCurrent] = useState<TvSeries | null>(() =>
    pickWeighted(
      pickerCandidates(data, DEFAULT_PICKER_OPTIONS, isFavorite),
      mean,
      Math.random,
      null,
      isFavorite
    )
  )

  const pool = useMemo(() => pickerPool(data, options.mode), [data, options.mode])
  // Chips from the pool the pick draws from (favorites only when that's on)
  const genres = useMemo(
    () => pickerGenres(pickerChipPool(data, options.mode, options.favoritesOnly, isFavorite)),
    [data, options.mode, options.favoritesOnly, isFavorite]
  )
  // "Favorites only" is offered only when the mode's pool has a favorite
  const hasFavorites = useMemo(() => pool.some(isFavorite), [pool, isFavorite])
  const candidates = useMemo(
    () => pickerCandidates(data, options, isFavorite),
    [data, options, isFavorite]
  )
  const everythingFinished = useMemo(() => pickerPool(data, 'either').length === 0, [data])

  // A new restriction → a new pick from the narrowed pool (a different show while there's one)
  const restrict = (requested: PickerOptions) => {
    const next = normalizePickerOptions(data, requested, isFavorite)
    setOptions(next)
    setCurrent(
      pickWeighted(
        pickerCandidates(data, next, isFavorite),
        mean,
        Math.random,
        current,
        isFavorite,
        next.budget
      )
    )
  }
  const toggleGenre = (g: string, on: boolean) =>
    restrict({
      ...options,
      genres: on ? [...options.genres, g] : options.genres.filter((x) => x !== g),
    })

  if (everythingFinished) {
    return (
      <Empty
        description={
          hasDropped
            ? 'Nothing left to start or continue — every unfinished show is marked dropped.'
            : 'Nothing left to start or continue — every show is finished.'
        }
      />
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Segmented
        id="picker-mode"
        aria-label="Continue or start new"
        block
        value={options.mode}
        onChange={(mode) => restrict(withPickerMode(data, options, mode, isFavorite))}
        options={MODE_OPTIONS}
      />
      {/* Shifts the odds toward shows that fit the time (never excludes one); not saved */}
      <Segmented
        id="picker-budget"
        aria-label="Time I have"
        block
        value={options.budget}
        onChange={(budget) => restrict({ ...options, budget })}
        options={narrow ? PICKER_BUDGET_OPTIONS_NARROW : PICKER_BUDGET_OPTIONS}
      />
      {hasFavorites && (
        <Button
          id="picker-favorites"
          size="small"
          shape="round"
          icon={<HeartFilled aria-hidden="true" />}
          type={options.favoritesOnly ? 'primary' : 'default'}
          aria-pressed={options.favoritesOnly}
          style={{ alignSelf: 'flex-start' }}
          onClick={() => restrict({ ...options, favoritesOnly: !options.favoritesOnly })}
        >
          Favorites only
        </Button>
      )}
      {genres.length > 0 && (
        <div
          role="group"
          aria-label="Mood (genres)"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}
        >
          {/* Toggle buttons, not antd CheckableTag (a span: no focus, no keyboard) */}
          {genres.map((g) => {
            const on = options.genres.includes(g)
            return (
              <Button
                key={g}
                size="small"
                shape="round"
                type={on ? 'primary' : 'default'}
                aria-pressed={on}
                onClick={() => toggleGenre(g, !on)}
              >
                {g}
              </Button>
            )
          })}
        </div>
      )}

      {current ? (
        <Suggestion
          series={current}
          theme={theme}
          ratingScale={ratingScale}
          favorite={isFavorite(current)}
        />
      ) : (
        <Empty description="No show matches these choices.">
          <Button onClick={() => restrict(DEFAULT_PICKER_OPTIONS)}>Clear</Button>
        </Empty>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Text type="secondary" style={{ fontSize: FONT.small, marginRight: 'auto' }}>
          Favours higher-rated shows
        </Text>
        <Button
          id="picker-again"
          icon={<ReloadOutlined />}
          // With no current pick (the choices changed under it), one candidate is enough
          disabled={candidates.length < (current ? 2 : 1)}
          onClick={() =>
            setCurrent(
              pickWeighted(candidates, mean, Math.random, current, isFavorite, options.budget)
            )
          }
        >
          Pick again
        </Button>
        <Button
          id="picker-open"
          type="primary"
          disabled={!current}
          aria-label={
            current
              ? `Open show: ${showAccessibleName(current, { favorite: isFavorite(current) })}`
              : undefined
          }
          onClick={() => current && onOpenShow(current.tvId)}
        >
          Open show
        </Button>
      </div>
    </div>
  )
}

function Suggestion({
  series,
  theme,
  ratingScale,
  favorite,
}: {
  series: TvSeries
  theme: Theme
  ratingScale: RatingScale
  favorite: boolean
}) {
  const left = minutesLeft(series)
  const started = progressOf(series) !== 'notStarted'
  return (
    <div
      id="picker-suggestion"
      aria-live="polite"
      style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}
    >
      <PosterThumb
        series={series}
        width={96}
        height={144}
        iconSize={28}
        bg={theme.posterFallbackBg}
        radius={6}
      />
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <Title level={4} style={{ margin: 0 }}>
          {showName(series)}
          {favorite && (
            <HeartFilled
              aria-label="favorite"
              style={{ color: theme.star, marginLeft: 8, fontSize: 16 }}
            />
          )}
        </Title>
        <Space size={8} wrap>
          {series.voteAverage != null ? (
            <RatingBadge value={series.voteAverage} theme={theme} scale={ratingScale} />
          ) : (
            <Text type="secondary">Not rated</Text>
          )}
          <Text>
            {started
              ? `${formatCount(series.episodesWatched)} / ${countLabel(series.totalEpisodes, ['episode', 'episodes'])}`
              : 'Not started'}
          </Text>
        </Space>
        {left != null && left > 0 && <Text type="secondary">{formatDuration(left)} left</Text>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {series.genres.map((g) => (
            <GenreTag key={g} genre={g} />
          ))}
        </div>
      </div>
    </div>
  )
}
