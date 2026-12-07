import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import {
  Button,
  Card,
  Col,
  ConfigProvider,
  Descriptions,
  Empty,
  Progress,
  Row,
  Space,
  Tag,
  Typography,
  theme as antTheme,
} from 'antd'
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExportOutlined,
  PlayCircleOutlined,
  StarFilled,
  TrophyOutlined,
} from '@ant-design/icons'
import { readyData, useShow, useTvData } from '../context/useTvDataContext'
import { getTvIndex } from '../utils/tvIndex'
import {
  isTopTenth,
  languageName,
  libraryRank,
  nextSeason,
  seasonInProgress,
  showAccessibleName,
  showName,
  similarShows,
  similarReasonLabel,
  watchOrderNeighbors,
  type LibraryRank,
} from '../utils/derive'
import { episodesLeft, progressPercent } from '../utils/progress'
import { countLabel, formatCount, formatDate, formatDuration, formatRating } from '../utils/format'
import { useTheme } from '../ThemeContext'
import {
  FONT,
  SECTION_GAP,
  SHOW_DETAIL_LIMITS,
  SPACING,
  cardStyle as baseCardStyle,
  GUTTER,
} from '../constants/layout'
import { completionColor, droppedChipColors, ratingTierColors } from '../constants/colors'
import { PROGRESS_LABELS } from '../constants/labels'
import { StatusTag } from '../components/StatusTag'
import { GenreTag } from '../components/GenreTag'
import { useRatingScale } from '../hooks/useRatingScale'
import { StatCard } from '../components/StatCard'
import { DataGate } from '../components/DataGate'
import { ShowDetailSkeleton } from '../components/skeletons/ShowDetailSkeleton'
import { FilterLink } from '../components/FilterLink'
import { showsLink } from '../utils/showsLink'
import { ShowLink } from '../components/ShowLink'
import { PosterThumb } from '../components/PosterThumb'
import { PosterPlaceholder } from '../components/PosterPlaceholder'
import { WatchOrderNav } from './showDetail/WatchOrderNav'
import { PersonalCard } from './showDetail/PersonalCard'
import { heroLayout } from './showDetail/heroLayout'
import { useBreakpoints } from '../hooks/useBreakpoints'
import { usePersonal } from '../context/usePersonal'
import { personalEntry } from '../utils/personal'
import { SearchShowsForm } from '../components/SearchShowsForm'
// useParams already decodes the id: never decode it again (a literal `%41` stays `%41`)
import { bestShowMatches, normalizeText } from '../utils/fuzzy'
import { usePosterColor } from '../hooks/usePosterColor'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { heroTextBase, tintBackground } from '../utils/posterColor'
import { useClampOverflow } from '../hooks/useClampOverflow'
import { MOTION, transition } from '../constants/motion'
import { useGo } from '../routes/useGo'
import { POSTER_MORPH_NAME } from '../utils/posterMorph'
import { pathOf, rowOf } from '../routes/matchPage'

// Back fallback (no in-app history) and the not-found way out: the page table's parent (Shows)
const PARENT_PATH = pathOf(rowOf('showDetail').parent)

const { Title, Text } = Typography

// A name (network, actor, keyword) as a tag linking to Shows searched for it — search indexes all
// of them, so the result always includes this show
function SearchTagLink({ value, fontSize }: { value: string; fontSize?: number }) {
  return (
    <FilterLink to={showsLink({ q: value })} ariaLabel={`Shows matching ${value}`}>
      <Tag {...(fontSize ? { style: { fontSize } } : {})}>{value}</Tag>
    </FilterLink>
  )
}

const formatRank = (r: LibraryRank) => `#${r.rank} of ${r.of}`

export function ShowDetailPage() {
  const { id } = useParams()
  const go = useGo()
  const location = useLocation()
  const tvData = useTvData()
  const data = readyData(tvData)
  const personal = usePersonal()
  const hero = heroLayout(useBreakpoints())
  const theme = useTheme()
  const ratingScale = useRatingScale()
  const [overviewExpanded, setOverviewExpanded] = useState(false)
  // URL-keyed (like PosterThumb): a new show's poster gets a fresh attempt with no reset
  const [failedPosterUrl, setFailedPosterUrl] = useState<string | null>(null)
  const overviewRef = useRef<HTMLParagraphElement>(null)

  const lookup = useShow(id)
  const series = lookup.status === 'found' ? lookup.show : undefined
  const similar = useMemo(() => (series ? similarShows(series, data) : []), [series, data])
  // Poster tint: only for a poster that hasn't failed, never in High Contrast (its AAA guarantees
  // are the point of the theme); weakened / dropped by tintBackground to keep text ≥ 4.5:1
  const reducedMotion = usePrefersReducedMotion()
  // The poster that hasn't failed: the hero <img> and the tint both use it
  const livePosterUrl =
    series?.posterUrl != null && failedPosterUrl !== series.posterUrl ? series.posterUrl : null
  const posterColor = usePosterColor(livePosterUrl)
  // The rendered antd tokens (colorLink: the hero's "Show more" link, kept readable on the tint)
  const { token } = antTheme.useToken()
  const tint = useMemo(
    () =>
      posterColor && theme.name !== 'High Contrast'
        ? tintBackground(theme.contentBg, posterColor, heroTextBase(theme), [token.colorLink])
        : null,
    [posterColor, theme, token.colorLink]
  )
  // Hero secondary text (Text type="secondary" — antd's colorTextDescription, 0.45 alpha) at
  // colorTextSecondary (0.65) instead: 0.45 is below 4.5:1 even untinted on light themes, and 0.65
  // is what tintBackground keeps readable (HERO_TEXT_ALPHAS)
  const heroTextTheme = useMemo(
    () => ({ token: { colorTextDescription: token.colorTextSecondary } }),
    [token.colorTextSecondary]
  )
  // Show not found with a readable id (/shows/breaking-bad): name suggestions. A number no show
  // has gets none (a link to Shows instead). Any digit run counts here (`007`, `0`), unlike
  // findShow's canonical-id rule: those still read as "No show has ID …", not as a name.
  const numericId = id != null && /^\d+$/.test(id)
  const nameMatches = useMemo(
    () => (!series && id && !numericId ? bestShowMatches(id, data) : []),
    [series, id, numericId, data]
  )
  const tvId = series?.tvId
  const neighbors = useMemo(
    () => (tvId != null ? watchOrderNeighbors(data, tvId) : null),
    [data, tvId]
  )
  // Whole-library ranks (never a filtered subset) — unknown own value → null → row hidden
  const ranks = useMemo(
    () =>
      series && {
        rating: libraryRank(data, series, (s) => s.voteAverage),
        watchTime: libraryRank(data, series, (s) => s.totalRuntimeWatched),
        popularity: libraryRank(data, series, (s) => s.popularity),
      },
    [data, series]
  )

  // Reset per-show UI state when navigating to a different show (the page
  // isn't remounted on /shows/1 → /shows/2). See AppLayout.tsx's identical
  // note: the "adjust state during render" alternative (avoids
  // react-hooks/set-state-in-effect) misbehaves under React.StrictMode in
  // this codebase — a plain effect is what's correct here.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOverviewExpanded(false)
  }, [id])

  // Show "Show more" only when the 4-line clamp actually truncates (measured at the current width;
  // not re-measured while expanded — the clamp is off then)
  const overviewOverflows = useClampOverflow(overviewRef, {
    enabled: !overviewExpanded,
    contentKey: series?.overview,
  })

  // Hooks stay above the gate (they run while loading too); DataGate calls this only with loaded
  // data, so the not-found Empty never flashes during loading.
  const renderShow = () => {
    if (!series) {
      return (
        <div
          style={{
            minHeight: '60vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: SPACING.lg,
          }}
        >
          <Empty
            style={{ margin: 0 }}
            description={
              <>
                <Text strong>Show not found</Text>
                <br />
                {/* The id is URL text: React text only, never markup */}
                <Text type="secondary" id="notfound-id">
                  {numericId
                    ? `No show has ID ${id} — it may have been removed from the CSV`
                    : `No show matches “${id ?? ''}”`}
                </Text>
              </>
            }
          />
          {nameMatches.length > 0 && (
            <nav id="notfound-suggestions" aria-label="Did you mean">
              <Text type="secondary">Did you mean:</Text>
              <ul style={{ margin: `${SPACING.xs}px 0 0`, paddingInlineStart: 18 }}>
                {nameMatches.map((s) => (
                  <li key={s.tvId}>
                    <ShowLink tvId={s.tvId} ariaLabel={showName(s)} plain={false}>
                      {showName(s)}
                    </ShowLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <SearchShowsForm
            key={id}
            defaultValue={numericId ? undefined : normalizeText(id ?? '')}
          />
          <Button
            id="notfound-shows-link"
            icon={<ArrowLeftOutlined />}
            onClick={() => go(PARENT_PATH)}
          >
            {numericId ? 'Browse all shows' : 'Back to Shows'}
          </Button>
        </div>
      )
    }

    const badge = ratingTierColors(series.voteAverage, theme, ratingScale)
    const view = getTvIndex(data).view(series)
    const completion = progressPercent(view.progress)
    const entry = personalEntry(personal.entries, series.tvId)
    const dropped = entry?.dropped === true
    // Time left / Next read as secondary once the show is dropped
    const waitingFont = dropped ? FONT.small : FONT.body
    const leftEps = episodesLeft(series)
    const leftMins = view.remainingMinutes
    const next = nextSeason(series)
    const inProgress = seasonInProgress(series)
    const allSeasons = Array.from({ length: series.seasons ?? 0 }, (_, i) => i + 1)
    const cardStyle = baseCardStyle(theme)
    const highlight = isTopTenth(ranks?.rating ?? null)
      ? 'Top 10% rated in your library'
      : isTopTenth(ranks?.watchTime ?? null)
        ? 'Top 10% most watched in your library'
        : null

    return (
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: SPACING.sm,
            flexWrap: 'wrap',
            marginBottom: SECTION_GAP / 2,
          }}
        >
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => (location.key === 'default' ? go(PARENT_PATH) : go(-1))}
          >
            Back
          </Button>
          {/* The one external link built from data: fixed TMDB origin + `tvId`, a parsed positive
              integer (parseSeriesCsv rejects anything else) — never a CSV string field */}
          <Button
            id="open-on-tmdb"
            href={`https://www.themoviedb.org/tv/${series.tvId}`}
            target="_blank"
            rel="noopener noreferrer"
            icon={<ExportOutlined />}
          >
            Open on TMDB
          </Button>
        </div>

        {neighbors && <WatchOrderNav neighbors={neighbors} />}

        {/* Hero: poster left, all info + stat cards right. Tinted by the poster's color when it
            can be read (padding / radius / border always, so nothing moves when the tint lands) */}
        <ConfigProvider theme={heroTextTheme}>
          <div
            id="show-hero"
            data-tinted={tint ? 'true' : undefined}
            style={{
              display: 'flex',
              gap: SPACING.xl,
              marginBottom: SECTION_GAP,
              flexDirection: hero.direction,
              alignItems: 'flex-start',
              padding: SPACING.md,
              borderRadius: 12,
              border: `1px solid ${tint ? tint.border : 'transparent'}`,
              backgroundColor: tint ? tint.background : 'transparent',
              transition: transition(MOTION.detailTint, reducedMotion),
            }}
          >
            {livePosterUrl != null ? (
              // The hero: where the clicked card's poster moves to (utils/posterMorph.ts). Keyed by
              // the show, so the next show's hero mounts with the name again
              <img
                key={series.tvId}
                data-morph="hero"
                src={livePosterUrl}
                alt={showName(series)}
                onError={() => setFailedPosterUrl(livePosterUrl)}
                style={{
                  viewTransitionName: POSTER_MORPH_NAME,
                  width: hero.posterWidth,
                  maxWidth: 280,
                  borderRadius: 12,
                  objectFit: 'cover',
                  flexShrink: 0,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                }}
              />
            ) : (
              <PosterPlaceholder
                key={series.tvId}
                morph="hero"
                series={series}
                size={56}
                bg={theme.posterFallbackBg}
                style={{
                  viewTransitionName: POSTER_MORPH_NAME,
                  width: hero.posterWidth,
                  maxWidth: 280,
                  aspectRatio: '2/3',
                  borderRadius: 12,
                  flexShrink: 0,
                  border: `1px solid ${theme.borderColor}`,
                }}
              />
            )}

            <div style={{ flex: 1, minWidth: 0 }}>
              {/* Title + Status */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginBottom: 8,
                }}
              >
                <Title level={3} style={{ margin: 0, lineHeight: 1.2 }}>
                  {showName(series)}
                </Title>
                {series.status && (
                  <FilterLink
                    to={showsLink({ status: series.status })}
                    ariaLabel={`Shows with status ${series.status}`}
                  >
                    <StatusTag status={series.status} plain style={{ fontSize: FONT.small }} />
                  </FilterLink>
                )}
                {/* Marked dropped in Your take — the Shows grid chip's colors (droppedChipColors) */}
                {dropped && (
                  <Tag
                    id="dropped-tag"
                    style={{
                      margin: 0,
                      ...droppedChipColors(theme),
                      paddingInline: 6,
                      fontSize: FONT.small,
                    }}
                  >
                    Dropped
                  </Tag>
                )}
              </div>

              {/* Top-10% highlight — one line, rating preferred over watch time */}
              {highlight && (
                <Text
                  id="library-highlight"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 8,
                    fontSize: FONT.body,
                  }}
                >
                  <TrophyOutlined style={{ color: theme.star }} />
                  {highlight}
                </Text>
              )}

              {/* Meta row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 10,
                  flexWrap: 'wrap',
                }}
              >
                {series.voteAverage != null && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      background: badge?.fill,
                      color: badge?.onFill,
                      padding: '3px 9px',
                      borderRadius: 6,
                      fontWeight: 700,
                      fontSize: FONT.emphasis,
                    }}
                  >
                    <StarFilled />
                    {formatRating(series.voteAverage)}
                  </span>
                )}
                {series.firstAirYear != null && <Text type="secondary">{series.firstAirYear}</Text>}
                {series.ageRating && <Tag>{series.ageRating}</Tag>}
                {series.language != null && (
                  <Text type="secondary" style={{ fontSize: FONT.small }} title={series.language}>
                    {languageName(series.language)}
                  </Text>
                )}
              </div>

              {/* Tagline */}
              {series.tagline != null && (
                <Text
                  italic
                  type="secondary"
                  style={{ display: 'block', marginBottom: 8, fontSize: FONT.body }}
                >
                  &ldquo;{series.tagline}&rdquo;
                </Text>
              )}

              {/* Overview with expand/collapse */}
              <p
                ref={overviewRef}
                style={{
                  margin: '0 0 4px',
                  lineHeight: 1.65,
                  fontSize: FONT.emphasis,
                  ...(overviewExpanded
                    ? {}
                    : {
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 4,
                        WebkitBoxOrient: 'vertical',
                      }),
                }}
              >
                {series.overview}
              </p>
              {overviewOverflows || overviewExpanded ? (
                <Button
                  type="link"
                  size="small"
                  onClick={() => setOverviewExpanded((e) => !e)}
                  style={{ padding: '0 0 10px', height: 'auto' }}
                >
                  {overviewExpanded ? 'Show less' : 'Show more'}
                </Button>
              ) : (
                <div style={{ marginBottom: 10 }} />
              )}

              {/* Genres */}
              <Space wrap size={6} style={{ marginBottom: 14 }}>
                {series.genres.map((g) => (
                  <FilterLink
                    key={g}
                    to={showsLink({ genre: g })}
                    ariaLabel={`Shows in genre ${g}`}
                  >
                    <GenreTag genre={g} />
                  </FilterLink>
                ))}
              </Space>

              {/* Stat cards inline */}
              <Row gutter={GUTTER.outer}>
                {[
                  {
                    title: 'Episodes Watched',
                    value: series.episodesWatched,
                    suffix: `/ ${series.totalEpisodes}`,
                    prefix: <PlayCircleOutlined />,
                    color: theme.chartColors[0],
                  },
                  {
                    title: 'Watch Time',
                    value: formatDuration(series.totalRuntimeWatched),
                    prefix: <ClockCircleOutlined />,
                    color: theme.chartColors[3],
                  },
                  {
                    title: 'Seasons Watched',
                    value: series.seasonsWatched.length,
                    suffix: `/ ${series.seasons ?? '–'}`,
                    prefix: <TrophyOutlined />,
                    color: theme.chartColors[5],
                  },
                  // formatter: no thousands separator, and no count-up for a year
                  {
                    title: 'First Aired',
                    value: series.firstAirYear ?? '–',
                    prefix: <CalendarOutlined />,
                    color: theme.chartColors[2],
                    formatter: String,
                  },
                ].map(({ title, ...stat }) => (
                  // 4 across only from xl — below that the hero's text column (beside the poster) is too narrow
                  <Col key={title} xs={12} xl={6}>
                    <StatCard title={title} {...stat} shadow={cardStyle.boxShadow} compact />
                  </Col>
                ))}
              </Row>
            </div>
          </div>
        </ConfigProvider>

        {/* Show Details + Watch History */}
        <Row gutter={GUTTER.outer} style={{ marginBottom: SECTION_GAP }}>
          <Col xs={24} md={12}>
            <Card title="Show Details" size="small" style={{ ...cardStyle, height: '100%' }}>
              <Descriptions column={2}>
                <Descriptions.Item label="Seasons">{series.seasons ?? '–'}</Descriptions.Item>
                <Descriptions.Item label="Total Episodes">{series.totalEpisodes}</Descriptions.Item>
                <Descriptions.Item label="Ep. Runtime">
                  {series.episodeRuntime != null ? `${series.episodeRuntime} min` : '–'}
                </Descriptions.Item>
                {ranks?.rating && (
                  <Descriptions.Item label="Rating rank">
                    {formatRank(ranks.rating)}
                  </Descriptions.Item>
                )}
                {ranks?.watchTime && (
                  <Descriptions.Item label="Watch-time rank">
                    {formatRank(ranks.watchTime)}
                  </Descriptions.Item>
                )}
                <Descriptions.Item label="Popularity">
                  {ranks?.popularity ? (
                    <span title={series.popularity.toFixed(1)}>{formatRank(ranks.popularity)}</span>
                  ) : (
                    series.popularity.toFixed(1)
                  )}
                </Descriptions.Item>
                {series.voteCount > 0 && (
                  <Descriptions.Item label="Vote Count">
                    {formatCount(series.voteCount)}
                  </Descriptions.Item>
                )}
                <Descriptions.Item label="First Air Date">
                  {formatDate(series.firstAirDate)}
                </Descriptions.Item>
                <Descriptions.Item label="Last Air Date">
                  {formatDate(series.lastEpisodeAirDate)}
                </Descriptions.Item>
                {series.networks.length > 0 && (
                  <Descriptions.Item label="Networks">
                    <Space wrap size={4}>
                      {series.networks.map((n) => (
                        <FilterLink
                          key={n}
                          to={showsLink({ network: n })}
                          ariaLabel={`Shows on network ${n}`}
                        >
                          <Tag>{n}</Tag>
                        </FilterLink>
                      ))}
                    </Space>
                  </Descriptions.Item>
                )}
                {series.creators.length > 0 && (
                  <Descriptions.Item label="Creators" span="filled">
                    {/* One link per creator, same comma-separated look as before */}
                    {series.creators.map((c, i) => (
                      <Fragment key={c}>
                        {i > 0 && ', '}
                        <FilterLink to={showsLink({ q: c })} ariaLabel={`Shows matching ${c}`}>
                          {c}
                        </FilterLink>
                      </Fragment>
                    ))}
                  </Descriptions.Item>
                )}
              </Descriptions>
            </Card>
          </Col>

          <Col xs={24} md={12}>
            <Card title="Watch History" size="small" style={{ ...cardStyle, height: '100%' }}>
              {/* The completion when dropped isn't recorded: the current one */}
              {dropped && (
                <Text
                  strong
                  id="dropped-at"
                  style={{ display: 'block', fontSize: FONT.emphasis, marginBottom: 8 }}
                >
                  Dropped at {completion} %
                </Text>
              )}
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text type="secondary" style={{ fontSize: FONT.emphasis }}>
                    Episode Completion
                  </Text>
                  <Text strong style={{ fontSize: FONT.emphasis }}>
                    {completion}%
                  </Text>
                </div>
                <Progress
                  percent={completion}
                  strokeColor={completionColor(completion, theme)}
                  showInfo={false}
                  size="small"
                />
                <Text type="secondary" style={{ fontSize: FONT.body }}>
                  {formatCount(series.episodesWatched)} of{' '}
                  {countLabel(series.totalEpisodes, ['episode', 'episodes'])}
                </Text>
                {leftMins != null && leftEps > 0 && (
                  <Text
                    type="secondary"
                    id="time-left"
                    style={{ display: 'block', fontSize: waitingFont }}
                  >
                    Time left · <Text strong>{formatDuration(leftMins)}</Text> ·{' '}
                    {countLabel(leftEps, ['episode', 'episodes'])}
                  </Text>
                )}
                {next != null && (
                  <Text type="secondary" style={{ display: 'block', fontSize: waitingFont }}>
                    Next · <Text strong>Season {next}</Text>
                  </Text>
                )}
                {/* The season in progress (Partial Season, v0.4.183): "S3 · 5 of 8 episodes" */}
                {inProgress != null && (
                  <Text
                    type="secondary"
                    id="season-in-progress"
                    style={{ display: 'block', fontSize: FONT.body }}
                  >
                    In progress · <Text strong>S{inProgress.season}</Text> ·{' '}
                    {inProgress.total != null
                      ? `${formatCount(inProgress.episodes)} of ${countLabel(inProgress.total, ['episode', 'episodes'])}`
                      : countLabel(inProgress.episodes, ['episode', 'episodes'])}
                  </Text>
                )}
                {/* The generator's Last Watched date (v0.4.182); nothing for older rows */}
                {series.lastWatched != null && (
                  <Text
                    type="secondary"
                    id="last-watched"
                    style={{ display: 'block', fontSize: FONT.body }}
                  >
                    Last watched · <Text strong>{formatDate(series.lastWatched)}</Text>
                  </Text>
                )}
              </div>

              {allSeasons.length > 0 && (
                <div>
                  <Text type="secondary" style={{ fontSize: FONT.body }}>
                    Seasons
                  </Text>
                  <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {allSeasons.map((s) => {
                      const watched = series.seasonsWatched.includes(s)
                      return (
                        <Tag
                          key={s}
                          color={watched ? 'green' : 'default'}
                          icon={watched ? <CheckCircleOutlined /> : <ClockCircleOutlined />}
                          style={{ borderStyle: watched ? 'solid' : 'dashed' }}
                        >
                          S{s}
                        </Tag>
                      )
                    })}
                  </div>
                </div>
              )}
            </Card>
          </Col>
        </Row>

        <PersonalCard
          series={series}
          entry={entry}
          onChange={(patch) => personal.update(series.tvId, patch)}
          notesLoaded={personal.notesLoaded}
          theme={theme}
          style={{ ...cardStyle, marginBottom: SECTION_GAP }}
        />

        {/* Cast + Keywords side by side */}
        <Row gutter={GUTTER.outer}>
          {series.actors.length > 0 && (
            <Col xs={24} md={12}>
              <Card title="Cast" size="small" style={cardStyle}>
                <Space wrap size={4}>
                  {series.actors.slice(0, SHOW_DETAIL_LIMITS.actors).map((a) => (
                    <SearchTagLink key={a} value={a} />
                  ))}
                  {series.actors.length > SHOW_DETAIL_LIMITS.actors && (
                    <Text type="secondary">
                      +{series.actors.length - SHOW_DETAIL_LIMITS.actors} more
                    </Text>
                  )}
                </Space>
              </Card>
            </Col>
          )}
          {series.keywords.length > 0 && (
            <Col xs={24} md={series.actors.length > 0 ? 12 : 24}>
              <Card title="Keywords" size="small" style={cardStyle}>
                <Space wrap size={4}>
                  {series.keywords.slice(0, SHOW_DETAIL_LIMITS.keywords).map((k) => (
                    <SearchTagLink key={k} value={k} fontSize={FONT.body} />
                  ))}
                </Space>
              </Card>
            </Col>
          )}
        </Row>

        {/* More like this — hidden when no other show overlaps */}
        {similar.length > 0 && (
          <Card
            title="More like this"
            size="small"
            style={{ ...cardStyle, marginTop: SECTION_GAP }}
            id="more-like-this"
          >
            <Row gutter={GUTTER.inner}>
              {similar.map(({ show: s, reasons }) => {
                const reason = similarReasonLabel(reasons)
                const notStarted = getTvIndex(data).view(s).progressState === 'notStarted'
                return (
                  <Col key={s.tvId} xs={12} md={8} xl={4}>
                    <ShowLink
                      tvId={s.tvId}
                      ariaLabel={[showAccessibleName(s), reason, notStarted && 'not started']
                        .filter(Boolean)
                        .join(', ')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: SPACING.inner,
                        minWidth: 0,
                      }}
                    >
                      <PosterThumb
                        series={s}
                        width={48}
                        height={72}
                        iconSize={16}
                        bg={theme.posterFallbackBg}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Text
                          strong
                          ellipsis={{ tooltip: showName(s) }}
                          style={{ display: 'block', fontSize: FONT.body }}
                        >
                          {showName(s)}
                        </Text>
                        <Text type="secondary" style={{ fontSize: FONT.small }}>
                          <StarFilled style={{ color: theme.star, fontSize: FONT.caption }} />{' '}
                          {formatRating(s.voteAverage)}
                        </Text>
                        {notStarted && (
                          <Tag
                            className="similar-not-started"
                            style={{
                              marginInlineStart: SPACING.sm,
                              marginInlineEnd: 0,
                              paddingInline: 4,
                              fontSize: FONT.caption,
                              lineHeight: '16px',
                            }}
                          >
                            {PROGRESS_LABELS.notStarted}
                          </Tag>
                        )}
                        {/* Full text in the accessible name; ellipsis on narrow cards */}
                        <Text
                          type="secondary"
                          ellipsis
                          className="similar-reason"
                          style={{ display: 'block', fontSize: FONT.caption }}
                        >
                          {reason}
                        </Text>
                      </div>
                    </ShowLink>
                  </Col>
                )
              })}
            </Row>
          </Card>
        )}
      </div>
    )
  }

  return (
    <DataGate state={tvData} fallback={<ShowDetailSkeleton />} whole>
      {renderShow}
    </DataGate>
  )
}
