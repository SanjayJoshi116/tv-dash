import { memo } from 'react'
import { Card, Typography } from 'antd'
import { BulbOutlined } from '@ant-design/icons'
import type { Theme } from '../types/theme'
import type { Insight } from '../utils/insights'
import type { Scope } from '../utils/showFilters'
import { formatRating } from '../utils/format'
import { showsLink, type ShowsLinkInput } from '../utils/showsLink'
import { cardStyle } from '../constants/layout'
import { FilterLink } from './FilterLink'

const { Text } = Typography

interface Props {
  insights: Insight[]
  theme: Theme
  // Statistics: the active scope, kept by the links (like chart drill-down)
  scope?: Scope | undefined
}

// The sentences for buildInsights' numbers. Hidden when there's nothing to say.
export const InsightsCard = memo(function InsightsCard({ insights, theme, scope }: Props) {
  if (!insights.length) return null

  const link = (target: ShowsLinkInput, label: string, ariaLabel: string) => (
    <FilterLink to={showsLink(target, scope)} ariaLabel={ariaLabel}>
      <Text strong>{label}</Text>
    </FilterLink>
  )
  const genreLink = (genre: string) => link({ genre }, genre, `Shows in genre ${genre}`)

  const sentence = (i: Insight) => {
    switch (i.kind) {
      case 'genreShare':
        return (
          <>
            {genreLink(i.genre)} shows make up {i.pct}% of your watch time.
          </>
        )
      case 'completionGap':
        return (
          <>
            You&apos;ve watched {i.high.pct}% of {genreLink(i.high.genre)} episodes but only{' '}
            {i.low.pct}% of {genreLink(i.low.genre)}.
          </>
        )
      case 'ratingByProgress':
        return (
          <>
            Shows you finished average {formatRating(i.completed)}; your unstarted ones{' '}
            {formatRating(i.notStarted)}.
          </>
        )
      case 'topDecade':
        return (
          <>
            Shows from the{' '}
            {link({ years: [i.from, i.to] }, i.decade, `Shows first aired ${i.from}–${i.to}`)} hold
            the most watch time ({i.hours}h).
          </>
        )
      default: {
        const never: never = i
        return never
      }
    }
  }

  return (
    <Card
      id="insights"
      size="small"
      title={
        <>
          <BulbOutlined style={{ marginRight: 8 }} />
          Insights
        </>
      }
      style={cardStyle(theme)}
    >
      <ul
        style={{
          margin: 0,
          paddingInlineStart: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        {insights.map((i) => (
          <li key={i.kind}>
            <Text>{sentence(i)}</Text>
          </li>
        ))}
      </ul>
    </Card>
  )
})
