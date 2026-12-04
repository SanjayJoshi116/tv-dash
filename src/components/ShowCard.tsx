import { memo } from 'react'
import { Badge, Card, Popover, Typography } from 'antd'
import { CheckCircleFilled, HeartFilled } from '@ant-design/icons'
import type { TvSeries } from '../types/series'
import type { PersonalEntry } from '../types/personal'
import { completionColor, STATUSES, type RatingScale } from '../constants/colors'
import { StatusTag } from './StatusTag'
import { GenreTag } from './GenreTag'
import { useTheme } from '../ThemeContext'
import { episodesLabel, showAccessibleName, showName } from '../utils/derive'
import { progressOf, progressShare } from '../utils/progress'
import { PosterThumb } from './PosterThumb'
import { RatingBadge } from './RatingBadge'
import { ShowLink } from './ShowLink'
import { FONT } from '../constants/layout'

const { Text, Title, Paragraph } = Typography

interface Props {
  series: TvSeries
  // Shows grid (roving focus): this card's position, whether it's the grid's one Tab stop, and a
  // stable callback reporting focus (click or Tab) so the grid remembers it. Omitted = a plain card.
  gridIndex?: number | undefined
  tabStop?: boolean
  onGridFocus?: (index: number) => void
  // `sizes` for the poster's srcset (the grid's column width)
  posterSizes?: string
  // Hover preview (fine hovering pointer only — the grid decides)
  preview?: boolean
  // The user's own marks for this show (personal data)
  mine?: PersonalEntry | undefined
  // Rating cutoffs in effect (the page's useRatingScale(); a stable object)
  ratingScale: RatingScale
}

// Preview body: tagline, overview excerpt, status — CSV text rendered as text only
function PreviewContent({ series }: { series: TvSeries }) {
  return (
    <div style={{ maxWidth: 300 }}>
      {series.tagline != null && (
        <Text italic style={{ display: 'block', marginBottom: 6 }}>
          {series.tagline}
        </Text>
      )}
      {series.overview != null ? (
        <Paragraph ellipsis={{ rows: 5 }} style={{ marginBottom: 8, fontSize: FONT.body }}>
          {series.overview}
        </Paragraph>
      ) : (
        <Text type="secondary" style={{ display: 'block', marginBottom: 8, fontSize: FONT.body }}>
          No overview
        </Text>
      )}
      {series.status && <StatusTag status={series.status} plain style={{ margin: 0 }} />}
    </div>
  )
}

export const ShowCard = memo(function ShowCard({
  series,
  gridIndex,
  tabStop = true,
  onGridFocus,
  posterSizes,
  preview = false,
  mine,
  ratingScale,
}: Props) {
  const theme = useTheme()
  const share = progressShare(series)
  const pct = share != null ? share * 100 : null
  const completed = progressOf(series) === 'completed'
  const favorite = mine?.favorite === true
  // The user's verdict wins the pill slot over Completed
  const dropped = mine?.dropped === true

  const link = (
    <ShowLink
      tvId={series.tvId}
      ariaLabel={showAccessibleName(series, mine)}
      tabIndex={tabStop ? 0 : -1}
      gridIndex={gridIndex}
      onFocus={gridIndex != null ? () => onGridFocus?.(gridIndex) : undefined}
      style={{ height: '100%', borderRadius: 10 }}
    >
      <Card
        hoverable
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 10,
          overflow: 'hidden',
        }}
        styles={{ body: { padding: 12, display: 'flex', flexDirection: 'column', flex: 1 } }}
        cover={
          <div
            style={{
              position: 'relative',
              paddingTop: '150%',
              overflow: 'hidden',
              background: theme.posterFallbackBg,
            }}
          >
            <PosterThumb
              series={series}
              width="100%"
              height="100%"
              iconSize={40}
              bg={theme.posterFallbackBg}
              radius={0}
              sizes={posterSizes}
              style={{ position: 'absolute', inset: 0 }}
            />
            {series.voteAverage != null && (
              <Badge
                count={<RatingBadge value={series.voteAverage} theme={theme} scale={ratingScale} />}
                style={{ position: 'absolute', top: 8, right: 8 }}
              />
            )}
            {series.status === 'Returning Series' && (
              <span
                style={{
                  position: 'absolute',
                  top: 8,
                  left: 8,
                  background: STATUSES['Returning Series'].hex,
                  color: STATUSES['Returning Series'].onHex,
                  borderRadius: 4,
                  padding: '2px 6px',
                  fontSize: FONT.caption,
                }}
              >
                {STATUSES['Returning Series'].short}
              </span>
            )}
            {/* Decorative — the link's accessible name carries the progress and the marks */}
            {favorite && (
              <HeartFilled
                aria-hidden="true"
                className="show-card-favorite"
                style={{
                  position: 'absolute',
                  bottom: 10,
                  right: 8,
                  fontSize: 18,
                  color: theme.star,
                  filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.5))',
                }}
              />
            )}
            {dropped && (
              <span
                aria-hidden="true"
                className="show-card-dropped"
                style={{
                  position: 'absolute',
                  bottom: 10,
                  left: 8,
                  background: theme.headerBg,
                  color: theme.chartText,
                  border: `1px solid ${theme.borderColor}`,
                  borderRadius: 4,
                  padding: '2px 6px',
                  fontSize: FONT.caption,
                }}
              >
                Dropped
              </span>
            )}
            {completed && !dropped && (
              <span
                aria-hidden="true"
                className="show-card-completed"
                style={{
                  position: 'absolute',
                  bottom: 10,
                  left: 8,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  background: theme.tiers.success.fill,
                  color: theme.tiers.success.onFill,
                  borderRadius: 4,
                  padding: '2px 6px',
                  fontSize: FONT.caption,
                }}
              >
                <CheckCircleFilled /> Completed
              </span>
            )}
            {pct != null && (
              <div
                aria-hidden="true"
                className="show-card-progress"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: 3,
                  background: theme.chartGrid,
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: completionColor(pct, theme),
                  }}
                />
              </div>
            )}
          </div>
        }
      >
        <Title level={5} ellipsis={{ rows: 2 }} style={{ marginBottom: 4, marginTop: 0 }}>
          {showName(series)}
        </Title>
        <Text type="secondary" style={{ fontSize: FONT.small }} className="show-card-meta">
          {series.firstAirYear ?? '–'} ·{' '}
          {episodesLabel(series.episodesWatched, series.totalEpisodes)}
        </Text>
        <div
          style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', flexWrap: 'wrap', gap: 4 }}
        >
          {series.genres.slice(0, 2).map((g) => (
            <GenreTag key={g} genre={g} />
          ))}
        </div>
      </Card>
    </ShowLink>
  )

  if (!preview) return link
  // Mouse hover only (trigger="hover" never opens on focus); content rendered only when open.
  // Anchored on the link itself (ShowLink forwards its ref and handlers).
  return (
    <Popover
      trigger="hover"
      mouseEnterDelay={0.5}
      placement="right"
      title={showName(series)}
      content={<PreviewContent series={series} />}
    >
      {link}
    </Popover>
  )
})
