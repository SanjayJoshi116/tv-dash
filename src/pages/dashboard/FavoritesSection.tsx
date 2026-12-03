import type { NavigateFunction } from 'react-router-dom'
import { Button, Card } from 'antd'
import { HeartFilled } from '@ant-design/icons'
import type { TvSeries } from '../../types/series'
import type { Theme } from '../../themes'
import type { PersonalData } from '../../types/personal'
import { episodesLabel, showAccessibleName } from '../../utils/derive'
import { personalEntry } from '../../utils/personal'
import { cardStyle } from '../../constants/layout'
import { showsLink } from '../../utils/showsLink'
import { CompactShowRow } from './CompactShowRow'

interface Props {
  // Favorites, most recently watched first, already sliced (DashboardPage)
  shows: TvSeries[]
  personal: PersonalData
  theme: Theme
  navigate: NavigateFunction
}

// Dashboard "Favorites": the user's favorite shows (personal data) with progress and their own
// rating. Rendered only when there's at least one (DashboardPage passes null otherwise).
export function FavoritesSection({ shows, personal, theme, navigate }: Props) {
  return (
    <Card
      title={<span><HeartFilled aria-hidden="true" style={{ color: theme.star, marginRight: 6 }} />Favorites</span>}
      size="small"
      style={cardStyle(theme.isDark)}
      extra={<Button type="link" size="small" style={{ padding: 0 }} onClick={() => navigate(showsLink({ mine: 'favorites' }))}>View all</Button>}
    >
      {shows.map((series, i) => {
        const mine = personalEntry(personal, series.tvId)
        return (
          <CompactShowRow key={series.tvId} series={series} theme={theme} ariaLabel={showAccessibleName(series, mine)} divided={i > 0}>
            {episodesLabel(series.episodesWatched, series.totalEpisodes)}
            {mine?.myRating != null && <> · You {mine.myRating}</>}
          </CompactShowRow>
        )
      })}
    </Card>
  )
}
