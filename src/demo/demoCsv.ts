// Dev only (`?data=demo`, loaded with a dynamic import behind import.meta.env.DEV — never in a
// production chunk): a synthetic library for screenshots and trying edge cases in the browser.
// Covers each progress state, unknown values, several genres / networks / decades and one skipped
// row (for the warning banner). Separate from the e2e TEST_CSV on purpose: tests must not change
// when the demo does.
import { CSV_COLUMNS } from '../utils/parseSeriesCsv'

// The header row from the one column table (headers contain no commas or quotes)
const csv = (...rows: string[]) => [CSV_COLUMNS.map((c) => c.header).join(','), ...rows].join('\n')

interface DemoShow {
  id: number | string
  name: string
  year?: string
  genres?: string
  network?: string
  status?: string
  rating?: string
  seasons?: string
  watchedSeasons?: string
  episodes: [watched: number, total: number]
  runtime?: string
  lang?: string
  creator?: string
  keywords?: string
  lastWatched?: string // YYYY-MM-DD (v0.4.182); most demo rows leave it unknown, like older files
  partialSeason?: string // S3:5/8 (v0.4.183): the season in progress
}

// One CSV row in the column order of parseSeriesCsv's CSV_COLUMNS
function demoRow(s: DemoShow): string {
  const runtime = s.runtime ?? '45'
  const [watched, total] = s.episodes
  const minutes = Number.isFinite(Number(runtime)) ? String(watched * Number(runtime)) : '0'
  return [
    s.id,
    s.name,
    s.lang ?? 'en',
    s.seasons ?? '3',
    runtime,
    s.year ?? '2018',
    `"${s.genres ?? 'Drama'}"`,
    `"${s.creator ?? 'Demo Creator'}"`,
    `"${s.network ?? 'Demo Network'}"`,
    s.status ?? 'Ended',
    total,
    '2021-05-01',
    '24.5',
    '1200',
    s.rating ?? '7.8',
    '"Demo Actor, Other Actor"',
    `"${s.keywords ?? 'demo'}"`,
    s.year ? `${s.year}-01-15` : '',
    'A synthetic show for the demo dataset.',
    '',
    '',
    'TV-14',
    `"${s.watchedSeasons ?? ''}"`,
    watched,
    minutes,
    s.lastWatched ?? '',
    s.partialSeason ?? '',
  ].join(',')
}

export const DEMO_CSV = csv(
  demoRow({
    id: 101,
    name: 'Harbor Lights',
    year: '2012',
    genres: 'Drama,Mystery',
    network: 'Northline',
    rating: '8.6',
    watchedSeasons: '1,2,3',
    episodes: [30, 30],
    lastWatched: '2024-11-02',
  }),
  demoRow({
    id: 102,
    name: 'Orbit Station',
    year: '2019',
    genres: 'Sci-Fi & Fantasy,Drama',
    network: 'Skyward',
    status: 'Returning Series',
    rating: '8.1',
    seasons: '4',
    watchedSeasons: '1,2',
    // 20 watched = seasons 1–2 (8 each) + 4 of season 3
    partialSeason: 'S3:4/12',
    episodes: [20, 40],
  }),
  demoRow({
    id: 103,
    name: 'The Ledger',
    year: '2016',
    genres: 'Crime,Drama',
    network: 'Northline',
    rating: '7.4',
    watchedSeasons: '1',
    episodes: [8, 24],
  }),
  demoRow({
    id: 104,
    name: 'Laugh Track',
    year: '2005',
    genres: 'Comedy',
    network: 'Brightcast',
    rating: '7.0',
    runtime: '22',
    episodes: [0, 88],
  }),
  demoRow({
    id: 105,
    name: 'Paper Moons',
    year: '1998',
    genres: 'Animation,Family',
    network: 'Brightcast',
    rating: '6.2',
    runtime: '25',
    watchedSeasons: '1',
    episodes: [13, 52],
  }),
  demoRow({
    id: 106,
    name: 'Unknown Quantity',
    genres: 'Documentary',
    network: 'Skyward',
    rating: '',
    seasons: '',
    runtime: '',
    lang: '',
    episodes: [0, 0],
  }),
  demoRow({
    id: 107,
    name: 'Cold Case Files',
    year: '2021',
    genres: 'Crime,Mystery',
    network: 'Northline',
    status: 'Canceled',
    rating: '5.4',
    seasons: '1',
    watchedSeasons: '1',
    episodes: [10, 10],
  }),
  demoRow({
    id: 108,
    name: 'Silk Road',
    year: '2023',
    genres: 'Action & Adventure,War & Politics',
    network: 'Skyward',
    status: 'In Production',
    rating: '9.0',
    seasons: '2',
    episodes: [0, 16],
    lang: 'ja',
  }),
  '109,Broken Row,en', // wrong field count — shows the warning banner
  demoRow({
    id: 110,
    name: 'Night Shift',
    year: '2014',
    genres: 'Drama',
    network: 'Brightcast',
    rating: '7.9',
    watchedSeasons: '1,2',
    episodes: [26, 39],
    creator: 'Demo Creator,Second Creator',
  })
)
