import type { GenreMode, Progress, SortKey } from '../types/filters'
import type { MineFilter } from '../types/personal'
import type { PickerBudget } from '../utils/picker'
import { formatDuration } from '../utils/format'

// User-facing option labels and copy: menus, filter chips, stat tile info

// Stat tile definitions (StatCard `info`) — shared by Statistics' StatsBar and the Dashboard tiles
export const STATS_TILE_INFO = {
  avgRating: 'Mean TMDB rating of the shows that have one (unrated shows are left out).',
  completion:
    'Episodes watched divided by total episodes, across all shows — long shows weigh more.',
  hours: 'Total runtime watched (episodes watched × episode runtime), all shows.',
  runtime: 'Mean episode length of the shows with a known runtime.',
  topGenre: 'The genre with the most watch time (a show counts for each of its genres).',
} as const

// Record<SortKey, …> so a new SortKey without a label fails to compile. Single source for
// FilterBar's options and ShowsPage's saved-value validation (insertion order = menu order).
const SORT_LABELS: Record<SortKey, string> = {
  // Direction-free: the direction toggle next to the menu (and table headers) set it
  recentFirst: 'Recently watched',
  voteAverage: 'Rating',
  myRating: 'My rating',
  popularity: 'Popularity',
  firstAirYear: 'Year',
  totalRuntimeWatched: 'Watch time',
  progress: 'Progress',
  episodesWatched: 'Episodes watched',
  name: 'Name',
}
export const SORT_OPTIONS = (Object.keys(SORT_LABELS) as SortKey[]).map((value) => ({
  label: SORT_LABELS[value],
  value,
}))

// Progress filter options (FilterBar select + chip) — a new Progress value without a label fails
// to compile; 'all' is the cleared select, not an option
export const PROGRESS_LABELS: Record<Exclude<Progress, 'all'>, string> = {
  notStarted: 'Not started',
  inProgress: 'In progress',
  completed: 'Completed',
}
export const PROGRESS_OPTIONS = (Object.keys(PROGRESS_LABELS) as Exclude<Progress, 'all'>[]).map(
  (value) => ({ label: PROGRESS_LABELS[value], value })
)

// Shows "Mine" filter (personal data) — select options + chip labels
export const MINE_LABELS: Record<MineFilter, string> = {
  favorites: 'Favorites',
  rated: 'Rated by me',
  dropped: 'Dropped',
  notDropped: 'Not dropped',
}
export const MINE_OPTIONS = (Object.keys(MINE_LABELS) as MineFilter[]).map((value) => ({
  label: MINE_LABELS[value],
  value,
}))

// Genre match mode Segmented (Shows "More filters" + Statistics scope)
export const GENRE_MODE_OPTIONS: { label: string; value: GenreMode }[] = [
  { label: 'All genres', value: 'all' },
  { label: 'Any genre', value: 'any' },
]

// "What should I watch?" time control (WatchPicker): Any time · 30m · 1h · An evening (3 hours)
export const PICKER_BUDGET_OPTIONS: { label: string; value: PickerBudget }[] = [
  { label: 'Any time', value: 'any' },
  { label: formatDuration(30), value: 30 },
  { label: formatDuration(60), value: 60 },
  { label: 'An evening', value: 180 },
]
// On a phone the four equal segments are 73–81 px wide (360–390 px screens): "An evening" and, on
// the narrower one, "Any time" don't fit
const NARROW_BUDGET_LABELS = new Map<PickerBudget, string>([
  ['any', 'Any'],
  [180, 'Evening'],
])
export const PICKER_BUDGET_OPTIONS_NARROW = PICKER_BUDGET_OPTIONS.map((o) => ({
  ...o,
  label: NARROW_BUDGET_LABELS.get(o.value) ?? o.label,
}))
