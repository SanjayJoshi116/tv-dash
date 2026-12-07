// The synthetic demo library: dev `?data=demo` (loaded with a dynamic import behind
// import.meta.env.DEV — never in a production chunk), and the public demo's tv_series.csv
// (scripts/write-demo-csv.mjs, v0.4.187): 12 hand-written anchors then ~140 seeded generated
// fictional shows (demoLibrary.ts, v0.4.224), byte-stable. DEMO_CSV is clean (v0.4.223): no
// skipped record, no notice; it covers every known status, each progress state and unknown values.
// DEMO_EDGE_CSV (dev `?data=demo-edge`) adds the edge rows: one skipped record and one row per
// notice reason, for the warning banner. demoCsv.test.ts parses both. Separate from the e2e
// TEST_CSV on purpose: tests must not change when the demo does.
import { csvOf, toCsvRow, type CsvRecord } from './csvRecord'
import { DEMO_COUNT, DEMO_SEED, generateDemoShows } from './demoLibrary'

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
  firstAirDate?: string // default: `${year}-01-15` (blank without a year)
  keywords?: string
  lastWatched?: string // YYYY-MM-DD (v0.4.182); most demo rows leave it unknown, like older files
  partialSeason?: string // S3:5/8 (v0.4.183): the season in progress
  cells?: CsvRecord // any column by name, applied last (overrides the fields above)
}

// Fictional people for the hand-written rows, picked by TV ID — not one shared placeholder cast,
// which would top the Statistics actor / creator charts (v0.4.225 look-and-tune)
const CAST = [
  'Mira Calloway',
  'Tobias Renn',
  'Ines Halvorsen',
  'Caleb Oduya',
  'Sofia Marchetti',
  'Ravi Anand',
  'Lotte Brenner',
  'Jude Ashworth',
  'Noor Haddad',
  'Felix Arkwright',
  'Hana Morimoto',
] as const
// One per anchor (12 names: TV IDs 101–112 mod 12 never collide), so no anchor creator outnumbers
// the generated ones (mostly one show each)
const CREATORS = [
  'Elena Varos',
  'Marcus Thale',
  'Priya Desai',
  'Gideon Lorne',
  'Ama Mensah',
  'Corin Vale',
  'Talia Brook',
  'Ewan Stroud',
  'Maren Solberg',
  'Idris Kole',
  'Juno Pereira',
  'Silas Wendt',
] as const
const byId = (list: readonly string[], id: number | string, step = 0): string =>
  list[(Number(id) + step) % list.length] ?? ''

// After the premiere, in the last season's year (May); blank for a show not aired (Planned / Pilot)
// or of unknown year / seasons
function lastEpisodeOf(s: DemoShow): string {
  if (s.status === 'Planned' || s.status === 'Pilot') return ''
  const year = Number(s.year)
  const seasons = Number(s.seasons ?? '3')
  if (!s.year || !Number.isInteger(year) || !(seasons >= 1)) return ''
  return `${year + seasons - 1}-05-01`
}

// One demo row: the derived cells and shared defaults, then `cells`
function demoRow(s: DemoShow): string {
  const runtime = s.runtime ?? '45'
  const [watched, total] = s.episodes
  const minutes = Number.isFinite(Number(runtime)) ? String(watched * Number(runtime)) : '0'
  return toCsvRow({
    'TV ID': s.id,
    Name: s.name,
    Language: s.lang ?? 'en',
    Seasons: s.seasons ?? '3',
    'Episode Runtime': runtime,
    'First Air Year': s.year ?? '2018',
    Genres: s.genres ?? 'Drama',
    Creators: s.creator ?? byId(CREATORS, s.id),
    Networks: s.network ?? 'Demo Network',
    Status: s.status ?? 'Ended',
    'Total Episodes': total,
    'Last Episode Air Date': lastEpisodeOf(s),
    Popularity: '24.5',
    'Vote Count': '1200',
    'Vote Average': s.rating ?? '7.8',
    'Actors/Actresses': `${byId(CAST, s.id)}, ${byId(CAST, s.id, 4)}`,
    'Keywords/Tags': s.keywords ?? 'demo',
    'First Air Date': s.firstAirDate ?? (s.year ? `${s.year}-01-15` : ''),
    Overview: 'A synthetic show for the demo dataset.',
    'Age Rating': 'TV-14',
    'Seasons Watched': s.watchedSeasons ?? '',
    'Episodes Watched': watched,
    'Total Runtime Watched (min)': minutes,
    'Last Watched': s.lastWatched ?? '',
    'Partial Season': s.partialSeason ?? '',
    ...s.cells,
  })
}

// The hand-written anchors (TV IDs 101–112; e2e uses Harbor Lights): first in watch order
const ANCHORS: DemoShow[] = [
  {
    id: 101,
    name: 'Harbor Lights',
    year: '2012',
    genres: 'Drama,Mystery',
    network: 'Northline',
    rating: '8.6',
    watchedSeasons: '1,2,3',
    episodes: [30, 30],
    lastWatched: '2024-11-02',
  },
  {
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
  },
  {
    id: 103,
    name: 'The Ledger',
    year: '2016',
    genres: 'Crime,Drama',
    network: 'Northline',
    rating: '7.4',
    watchedSeasons: '1',
    episodes: [8, 24],
  },
  {
    id: 104,
    name: 'Laugh Track',
    year: '2005',
    genres: 'Comedy',
    network: 'Brightcast',
    rating: '7.0',
    runtime: '22',
    episodes: [0, 88],
  },
  {
    id: 105,
    name: 'Paper Moons',
    year: '1998',
    // Not Family: FINISHED_GENRES are watched to the end (demoLibrary.ts) and this one isn't
    genres: 'Animation,Kids',
    network: 'Brightcast',
    rating: '6.2',
    runtime: '25',
    watchedSeasons: '1',
    episodes: [13, 52],
  },
  {
    id: 106,
    name: 'Unknown Quantity',
    genres: 'Documentary',
    network: 'Skyward',
    rating: '',
    seasons: '',
    runtime: '',
    lang: '',
    episodes: [0, 0],
  },
  {
    id: 107,
    name: 'Cold Trail',
    year: '2021',
    genres: 'Crime,Mystery',
    network: 'Northline',
    status: 'Canceled',
    rating: '5.4',
    seasons: '1',
    watchedSeasons: '1',
    episodes: [10, 10],
  },
  {
    id: 108,
    name: 'Silk Road',
    year: '2023',
    genres: 'Action & Adventure,Mystery', // not War & Politics (a FINISHED_GENRES genre)
    network: 'Skyward',
    status: 'In Production',
    rating: '9.0',
    seasons: '2',
    episodes: [0, 16],
    lang: 'ja',
  },
  {
    id: 110,
    name: 'Night Shift',
    year: '2014',
    genres: 'Drama',
    network: 'Brightcast',
    rating: '7.9',
    watchedSeasons: '1,2',
    episodes: [26, 39],
    creator: 'Priya Desai,Noa Ferrant', // its byId creator (110 mod 12 = 2) plus one of its own
  },
  {
    id: 111,
    name: 'Blueprint',
    year: '2027',
    genres: 'Drama',
    network: 'Skyward',
    status: 'Planned',
    rating: '',
    seasons: '1',
    episodes: [0, 10],
  },
  {
    id: 112,
    name: 'First Draft',
    year: '2026',
    genres: 'Comedy',
    network: 'Brightcast',
    status: 'Pilot',
    rating: '',
    seasons: '1',
    firstAirDate: '2026-12-15', // after DEMO_TODAY: a pilot not aired yet
    runtime: '30',
    episodes: [0, 1],
  },
]

// Anchors, then the seeded generated library (v0.4.224, demoLibrary.ts) — the same on every build
const ANCHOR_NAMES = new Set(ANCHORS.map((s) => s.name))
const DEMO_ROWS = [
  ...ANCHORS.map(demoRow),
  ...generateDemoShows(DEMO_SEED, DEMO_COUNT, ANCHOR_NAMES).map(toCsvRow),
]

// The public library (and dev `?data=demo`): loads with no warnings
export const DEMO_CSV = csvOf(DEMO_ROWS)

// One row per notice reason (each with that reason only) and one skipped record; TV IDs 900+
const EDGE_ROWS = [
  '900,Edge · Broken row,en', // raw, not a record: the wrong field count is a skipped record
  demoRow({ id: 901, name: 'Edge · Episodes over total', episodes: [12, 10] }),
  demoRow({
    id: 902,
    name: 'Edge · Season over count',
    seasons: '2',
    watchedSeasons: '1,2,3',
    episodes: [6, 20],
  }),
  demoRow({ id: 903, name: 'Edge · Negative value', episodes: [2, 10], cells: { Popularity: -1 } }),
  demoRow({
    id: 904,
    name: 'Edge · Bad date',
    episodes: [2, 10],
    cells: { 'First Air Date': '2019-13-40' },
  }),
  demoRow({
    id: 905,
    name: 'Edge · Bad last watched',
    episodes: [2, 10],
    lastWatched: 'yesterday',
  }),
  demoRow({ id: 906, name: 'Edge · Bad partial season', episodes: [2, 10], partialSeason: 'S?' }),
  demoRow({
    id: 907,
    name: 'Edge · Unsafe poster',
    episodes: [2, 10],
    cells: { 'Poster URL': 'https://example.com/poster.jpg' },
  }),
]

// Dev `?data=demo-edge`: the demo rows plus the edge rows (the warning banner and its notices)
export const DEMO_EDGE_CSV = csvOf([...DEMO_ROWS, ...EDGE_ROWS])
