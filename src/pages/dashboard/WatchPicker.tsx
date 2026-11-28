import { useMemo, useState } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import { Button, Empty, Modal, Segmented, Space, Tag, Typography } from 'antd'
import { BulbOutlined, ReloadOutlined } from '@ant-design/icons'
import type { TvSeries } from '../../types/series'
import type { Theme } from '../../themes'
import { formatRuntime, minutesLeft, showName } from '../../utils/derive'
import { genreTagColor } from '../../constants/ui'
import { RatingBadge } from '../../components/RatingBadge'
import { progressOf } from '../../utils/showFilters'
import {
  DEFAULT_PICKER_OPTIONS,
  pickerCandidates,
  pickerGenres,
  pickerMean,
  pickerPool,
  pickWeighted,
  withPickerMode,
  type PickerMode,
  type PickerOptions,
} from '../../utils/picker'
import { useSuspendShortcuts } from '../../hooks/useShortcutsSuspended'
import { PosterThumb } from '../../components/PosterThumb'

const { Text, Title } = Typography

const MODE_OPTIONS: { label: string; value: PickerMode }[] = [
  { label: 'Either', value: 'either' },
  { label: 'Continue', value: 'continue' },
  { label: 'Start new', value: 'start' },
]

interface LauncherProps {
  data: TvSeries[]
  theme: Theme
  navigate: NavigateFunction
}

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
export function WatchPicker({ open, onClose, data, theme, navigate }: Props) {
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
      <PickerBody data={data} theme={theme} onOpenShow={tvId => { onClose(); navigate(`/shows/${tvId}`) }} />
    </Modal>
  )
}

function PickerBody({ data, theme, onOpenShow }: { data: TvSeries[]; theme: Theme; onOpenShow: (tvId: number) => void }) {
  const mean = useMemo(() => pickerMean(data), [data])
  const [options, setOptions] = useState<PickerOptions>(DEFAULT_PICKER_OPTIONS)
  // The first pick happens on open (state initializer — one draw per open, not per render)
  const [current, setCurrent] = useState<TvSeries | null>(() => pickWeighted(pickerCandidates(data, DEFAULT_PICKER_OPTIONS), mean))

  const pool = useMemo(() => pickerPool(data, options.mode), [data, options.mode])
  const genres = useMemo(() => pickerGenres(pool), [pool])
  const candidates = useMemo(() => pickerCandidates(data, options), [data, options])
  const everythingFinished = useMemo(() => pickerPool(data, 'either').length === 0, [data])

  // A new restriction → a new pick from the narrowed pool (a different show while there's one)
  const restrict = (next: PickerOptions) => {
    setOptions(next)
    setCurrent(pickWeighted(pickerCandidates(data, next), mean, Math.random, current))
  }
  const toggleGenre = (g: string, on: boolean) =>
    restrict({ ...options, genres: on ? [...options.genres, g] : options.genres.filter(x => x !== g) })

  if (everythingFinished) {
    return <Empty description="Nothing left to start or continue — every show is finished." />
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Segmented
        id="picker-mode"
        aria-label="Continue or start new"
        block
        value={options.mode}
        onChange={mode => restrict(withPickerMode(data, options, mode))}
        options={MODE_OPTIONS}
      />
      {genres.length > 0 && (
        <div role="group" aria-label="Mood (genres)" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {/* Toggle buttons, not antd CheckableTag (a span: no focus, no keyboard) */}
          {genres.map(g => {
            const on = options.genres.includes(g)
            return (
              <Button key={g} size="small" shape="round" type={on ? 'primary' : 'default'} aria-pressed={on} onClick={() => toggleGenre(g, !on)}>
                {g}
              </Button>
            )
          })}
        </div>
      )}

      {current ? (
        <Suggestion series={current} theme={theme} />
      ) : (
        <Empty description="No show matches these choices.">
          <Button onClick={() => restrict(DEFAULT_PICKER_OPTIONS)}>Clear</Button>
        </Empty>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Text type="secondary" style={{ fontSize: 12, marginRight: 'auto' }}>Favours higher-rated shows</Text>
        <Button
          id="picker-again"
          icon={<ReloadOutlined />}
          disabled={candidates.length < 2}
          onClick={() => setCurrent(pickWeighted(candidates, mean, Math.random, current))}
        >
          Pick again
        </Button>
        <Button id="picker-open" type="primary" disabled={!current} onClick={() => current && onOpenShow(current.tvId)}>
          Open show
        </Button>
      </div>
    </div>
  )
}

function Suggestion({ series, theme }: { series: TvSeries; theme: Theme }) {
  const left = minutesLeft(series)
  const started = progressOf(series) !== 'notStarted'
  return (
    <div id="picker-suggestion" aria-live="polite" style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      <PosterThumb series={series} width={96} height={144} iconSize={28} bg={theme.posterFallbackBg} radius={6} />
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <Title level={4} style={{ margin: 0 }}>{showName(series)}</Title>
        <Space size={8} wrap>
          {series.voteAverage != null ? (
            <RatingBadge value={series.voteAverage} theme={theme} />
          ) : (
            <Text type="secondary">Not rated</Text>
          )}
          <Text>{started ? `${series.episodesWatched} / ${series.totalEpisodes} episodes` : 'Not started'}</Text>
        </Space>
        {left != null && left > 0 && <Text type="secondary">{formatRuntime(left)} left</Text>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {series.genres.map(g => (
            <Tag key={g} color={genreTagColor(g)} style={{ margin: 0, fontSize: 11 }}>{g}</Tag>
          ))}
        </div>
      </div>
    </div>
  )
}
