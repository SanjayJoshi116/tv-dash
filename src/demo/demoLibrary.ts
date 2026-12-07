// The seeded demo library generator (v0.4.224, pure): ~140 fictional shows of realistic size and
// spread for the public demo, the same on every run and machine — a fixed-seed PRNG (mulberry32),
// one stream consumed in a fixed order, no Math.random and no clock (dates step from DEMO_TODAY).
// Rows are consistent by construction (no parser notice): watched seasons are a prefix 1..k, the
// season in progress is k + 1 ≤ seasons, Episodes Watched = full seasons + that season's episodes.
// demoLibrary.test.ts pins properties (spread, order, dates), not values: tuning a weight is fine.
import type { CsvRecord } from './csvRecord'
import type { TvGenre } from '../types/series'

export const DEMO_SEED = 0x7d5eed
export const DEMO_COUNT = 140
// Every date derives from this, so the library doesn't age differently per build
export const DEMO_TODAY = '2026-11-30'

// mulberry32: a 32-bit seed → uniform floats in [0, 1)
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function makeRng(seed: number) {
  const next = mulberry32(seed)
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1))
  const pick = <T>(list: readonly T[]): T => {
    const v = list[Math.floor(next() * list.length)]
    if (v === undefined) throw new Error('pick: empty list')
    return v
  }
  const weighted = <T>(entries: readonly (readonly [T, number])[]): T => {
    const total = entries.reduce((sum, [, w]) => sum + w, 0)
    let r = next() * total
    for (const [value, w] of entries) {
      if ((r -= w) < 0) return value
    }
    const last = entries.at(-1)
    if (last === undefined) throw new Error('weighted: empty list')
    return last[0]
  }
  // Box–Muller from two draws (1 - next() keeps the log finite)
  const normal = (mean: number, sd: number) =>
    mean + sd * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next())
  const chance = (p: number) => next() < p
  return { next, int, pick, weighted, normal, chance }
}
type Rng = ReturnType<typeof makeRng>

// Titles a generated show must never take: the well-known titles title() can produce from the word
// lists below (a title outside its patterns can't come up, so isn't listed); the test checks it.
// No bare 'The <Noun>' pattern: one common noun is where real series titles collide (The Kitchen,
// The Embassy, The Crossing…).
export const FAMOUS_TITLES: ReadonlySet<string> = new Set([
  'Crimson Tide',
  'The Crimson Tide',
  'Golden Compass',
  'The Golden Compass',
])

const ADJECTIVES = [
  'Silent',
  'Hollow',
  'Northern',
  'Crimson',
  'Quiet',
  'Broken',
  'Golden',
  'Distant',
  'Paper',
  'Iron',
  'Glass',
  'Velvet',
  'Restless',
  'Pale',
  'Bright',
  'Wild',
  'Lonely',
  'Burning',
  'Frozen',
  'Hidden',
  'Salt',
  'Copper',
  'Midnight',
  'Second',
  'Small',
  'Open',
  'Tidal',
  'Narrow',
] as const
const NOUNS = [
  'Ledger',
  'Orchard',
  'Signal',
  'Frontier',
  'Lantern',
  'Canal',
  'Meridian',
  'Tide',
  'Archive',
  'Engine',
  'Garden',
  'Ridge',
  'Embassy',
  'Circuit',
  'Pilgrim',
  'Verdict',
  'Lighthouse',
  'Quarry',
  'Atlas',
  'Compass',
  'Station',
  'Ferry',
  'Parish',
  'Kitchen',
  'Precinct',
  'Parlor',
  'Current',
  'Shepherd',
  'Furnace',
  'Beacon',
  'Hangar',
  'Vineyard',
  'Harvest',
  'Crossing',
] as const
const PLACES = [
  'Kestrel Bay',
  'Ashford',
  'Port Morrow',
  'Larkspur',
  'Calder',
  'Brannock',
  'Wexley',
  'Halden',
  'Marrowgate',
  'Sable Point',
  'Tamsin',
  'Oakhurst',
  'Fenwick',
  'Greywater',
] as const
const FIRST_NAMES = [
  'Ada',
  'Bram',
  'Cora',
  'Dev',
  'Elin',
  'Farid',
  'Greta',
  'Hugo',
  'Imani',
  'Jonas',
  'Kenji',
  'Lena',
  'Mateo',
  'Nadia',
  'Oskar',
  'Priya',
  'Quinn',
  'Rafael',
  'Saoirse',
  'Tomas',
  'Uma',
  'Viktor',
  'Wren',
  'Yusuf',
  'Zara',
  'Anouk',
  'Bastien',
  'Celia',
  'Dario',
  'Esme',
] as const
const LAST_NAMES = [
  'Achterberg',
  'Brennan',
  'Castellano',
  'Dahl',
  'Eze',
  'Falk',
  'Gallo',
  'Hartley',
  'Ingram',
  'Jansen',
  'Kowalski',
  'Lindqvist',
  'Moreau',
  'Nakashima',
  'Okafor',
  'Petrov',
  'Quintero',
  'Rasmussen',
  'Sato',
  'Thorne',
  'Ueda',
  'Varga',
  'Whitlock',
  'Yilmaz',
  'Zeller',
  'Abernathy',
  'Bello',
  'Carrow',
  'Delacroix',
] as const
const NETWORKS = [
  'Northline',
  'Skyward',
  'Brightcast',
  'Meridian One',
  'Harborview TV',
  'Lumen',
  'Copperline',
  'Atlas Plus',
  'Riverside Channel',
  'Kestrel',
  'Nova Play',
  'Greyfield',
] as const

// TMDB's TV genres, weighted like a typical library (Drama, Crime, Comedy heavier)
const GENRE_WEIGHTS: readonly (readonly [TvGenre, number])[] = [
  ['Drama', 30],
  ['Crime', 16],
  ['Comedy', 14],
  ['Mystery', 9],
  ['Sci-Fi & Fantasy', 9],
  ['Action & Adventure', 7],
  ['Animation', 5],
  ['Documentary', 4],
  ['War & Politics', 3],
  ['Family', 3],
  ['Reality', 2],
  ['Western', 3],
  ['Kids', 1],
  ['Soap', 1],
]
const SHORT_FORM: ReadonlySet<TvGenre> = new Set(['Comedy', 'Animation', 'Kids', 'Family'])
const FACTUAL: ReadonlySet<TvGenre> = new Set(['Documentary', 'Reality'])
// Genres the demo viewer has watched every show of, so the "Genres explored" milestone has some
// (a genre counts with ≥ EXPLORED_GENRE_MIN_SHOWS shows, all completed — utils/milestones.ts)
export const FINISHED_GENRES: ReadonlySet<TvGenre> = new Set([
  'Family',
  'War & Politics',
  'Western',
])

const KEYWORDS: Partial<Record<TvGenre, readonly string[]>> = {
  Drama: ['family', 'grief', 'small town', 'ambition', 'secrets'],
  Crime: ['detective', 'heist', 'police', 'corruption', 'cold case'],
  Comedy: ['workplace', 'friendship', 'sitcom', 'roommates', 'satire'],
  Mystery: ['disappearance', 'investigation', 'conspiracy', 'island'],
  'Sci-Fi & Fantasy': ['space', 'time travel', 'magic', 'dystopia', 'artificial intelligence'],
  'Action & Adventure': ['espionage', 'survival', 'mercenary', 'chase'],
  Animation: ['adult animation', 'anthology', 'superhero'],
  Documentary: ['nature', 'true crime', 'history', 'science'],
  'War & Politics': ['election', 'cold war', 'diplomacy', 'resistance'],
}
const GENERIC_KEYWORDS = ['based on novel', 'miniseries', 'ensemble cast', 'period drama'] as const

const LANGUAGES = [
  ['en', 80],
  ['ko', 5],
  ['ja', 4],
  ['es', 4],
  ['fr', 3],
  ['de', 2],
  ['da', 2],
] as const

const OPENERS = [
  'A reluctant',
  'An ambitious',
  'A retired',
  'A young',
  'A disgraced',
  'An unlikely',
] as const
const SUBJECTS = [
  'detective reopens an old case',
  'family runs a failing business',
  'crew drifts far from home',
  'teacher uncovers a town secret',
  'group of friends shares one flat',
  'lawyer takes on her own firm',
  'pilot is stranded on a remote island',
  'chef rebuilds a restaurant',
] as const

type State = 'notStarted' | 'inProgress' | 'completed'

const DAY_MS = 86_400_000
const dayOf = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS
const isoOf = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10)
const daysBefore = (iso: string, days: number) => isoOf(dayOf(iso) - days)
const minIso = (a: string, b: string) => (a < b ? a : b)
const maxIso = (a: string, b: string) => (a > b ? a : b)
// A uniform day in [from, to] (ISO dates, from ≤ to)
const dateBetween = (rng: Rng, from: string, to: string) => isoOf(rng.int(dayOf(from), dayOf(to)))
const TODAY_YEAR = Number(DEMO_TODAY.slice(0, 4))

function title(rng: Rng): string {
  const pattern = rng.weighted([
    ['adjNoun', 6],
    ['place', 2],
    ['placeNoun', 2],
    ['theAdj', 2],
  ] as const)
  switch (pattern) {
    case 'adjNoun':
      return `${rng.pick(ADJECTIVES)} ${rng.pick(NOUNS)}`
    case 'place':
      return rng.pick(PLACES)
    case 'placeNoun':
      return `${rng.pick(PLACES)} ${rng.pick(NOUNS)}`
    case 'theAdj':
      return `The ${rng.pick(ADJECTIVES)} ${rng.pick(NOUNS)}`
  }
}

const person = (rng: Rng) => `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`

// 1–3 distinct genres, the first one decides runtime and episode counts
function genres(rng: Rng): TvGenre[] {
  const n = rng.weighted([
    [1, 3],
    [2, 5],
    [3, 2],
  ] as const)
  const out: TvGenre[] = []
  for (let tries = 0; out.length < n && tries < 20; tries++) {
    const g = rng.weighted(GENRE_WEIGHTS)
    if (!out.includes(g)) out.push(g)
  }
  return out
}

interface Generated {
  record: CsvRecord
  state: State
  sortKey: number
}

function generateOne(rng: Rng, id: number, name: string, state: State): Generated {
  const gs = genres(rng)
  const primary = gs[0] ?? 'Drama'
  const finished = gs.some((g) => FINISHED_GENRES.has(g))
  const drawn = rng.weighted([
    ['Ended', 62],
    ['Returning Series', 24],
    ['Canceled', 8],
    ['In Production', 2],
    ['Planned', 2],
    ['Pilot', 2],
  ] as const)
  // A show in a finished genre has aired (and is watched to the end, below)
  const status = finished && (drawn === 'Planned' || drawn === 'Pilot') ? 'Ended' : drawn
  const unaired = status === 'Planned' || status === 'Pilot'
  let year = unaired
    ? rng.int(TODAY_YEAR, TODAY_YEAR + 1)
    : rng.weighted([
        [rng.int(1985, 1994), 1],
        [rng.int(1995, 2004), 2],
        [rng.int(2005, 2014), 5],
        [rng.int(2015, 2024), 7],
        [rng.int(2025, TODAY_YEAR), 1],
      ] as const)
  if (status === 'Returning Series' && year < 2010) year = rng.int(2010, 2023)
  const maxSeasons =
    status === 'Canceled' ? 2 : status === 'In Production' ? 3 : status === 'Ended' ? 8 : 6
  const seasons = unaired ? 1 : Math.min(rng.int(1, maxSeasons), TODAY_YEAR - year + 1)
  const perSeason = SHORT_FORM.has(primary)
    ? rng.int(10, 22)
    : FACTUAL.has(primary)
      ? rng.int(4, 10)
      : rng.int(6, 13)
  const total = seasons * perSeason
  const runtime = SHORT_FORM.has(primary)
    ? rng.int(22, 30)
    : FACTUAL.has(primary)
      ? rng.int(40, 55)
      : rng.int(42, 60)

  // Progress, consistent by construction: full seasons 1..k, then maybe S{k+1}:w/perSeason
  const shown: State = unaired ? 'notStarted' : finished ? 'completed' : state
  let full = 0
  let partial = ''
  let watched = 0
  if (shown === 'completed') {
    full = seasons
    watched = total
  } else if (shown === 'inProgress') {
    full = rng.int(0, seasons - 1)
    if (full === 0 || rng.chance(0.7)) {
      const w = rng.int(1, perSeason - 1)
      partial = `S${full + 1}:${w}/${perSeason}`
      watched = full * perSeason + w
    } else watched = full * perSeason
  }
  const seasonsWatched = Array.from({ length: full }, (_, i) => i + 1).join(',')

  const rating = rng.chance(0.05)
    ? ''
    : String(Math.round(Math.min(9.4, Math.max(4.5, rng.normal(7.4, 0.8))) * 10) / 10)
  const pool = KEYWORDS[primary] ?? GENERIC_KEYWORDS
  const keywords = [...new Set([rng.pick(pool), rng.pick(pool), rng.pick(GENERIC_KEYWORDS)])]
  const creators = rng.chance(0.25) ? [person(rng), person(rng)] : [person(rng)]
  const actors = [person(rng), person(rng), person(rng)]
  const ageRating =
    primary === 'Kids'
      ? 'TV-Y7'
      : rng.weighted([
          ['TV-14', 5],
          ['TV-MA', 4],
          ['TV-PG', 2],
          ['TV-G', 1],
        ] as const)

  // Dates agree: an aired show premiered by DEMO_TODAY and its last episode is between the premiere
  // and DEMO_TODAY, in its last season's year; an unaired one premieres after DEMO_TODAY, no episode
  const firstAir = unaired
    ? dateBetween(rng, maxIso(`${year}-01-01`, isoOf(dayOf(DEMO_TODAY) + 1)), `${year}-12-31`)
    : dateBetween(rng, `${year}-01-01`, minIso(`${year}-12-31`, DEMO_TODAY))
  const lastYear = year + seasons - 1
  const lastEpisode = unaired
    ? ''
    : dateBetween(
        rng,
        maxIso(firstAir, `${lastYear}-01-01`),
        minIso(`${lastYear}-12-31`, DEMO_TODAY)
      )

  const record: CsvRecord = {
    'TV ID': id,
    Name: name,
    Language: rng.weighted(LANGUAGES),
    Seasons: seasons,
    'Episode Runtime': runtime,
    'First Air Year': year,
    Genres: gs.join(','),
    Creators: [...new Set(creators)].join(','),
    Networks: rng.pick(NETWORKS),
    Status: status,
    'Total Episodes': total,
    'Last Episode Air Date': lastEpisode,
    Popularity: Math.round(Math.exp(rng.normal(3, 0.8)) * 10) / 10,
    'Vote Count': Math.round(Math.exp(rng.normal(6.5, 1.2))),
    'Vote Average': rating,
    'Actors/Actresses': [...new Set(actors)].join(', '),
    'Keywords/Tags': keywords.join(','),
    'First Air Date': firstAir,
    Overview: `${rng.pick(OPENERS)} ${rng.pick(SUBJECTS)}.`,
    'Age Rating': ageRating,
    'Seasons Watched': seasonsWatched,
    'Episodes Watched': watched,
    'Total Runtime Watched (min)': watched * runtime,
    'Partial Season': partial,
  }
  // Watch order: in-progress shows lean late (the most recent rows), completed ones anywhere, not
  // started ones early — never among the last rows, so the most recent rows are all watched
  const r = rng.next()
  const sortKey = shown === 'inProgress' ? 0.6 + 0.4 * r : shown === 'notStarted' ? 0.5 * r : r
  return { record, state: shown, sortKey }
}

// A show last watched on `watched` premiered by then, and a completed one's last episode aired by
// then: pull its dates back if needed (First Air Year follows the premiere; seasons still fit the
// years aired, as the year only moves earlier)
function capDates({ record, state }: Generated, watched: string) {
  const firstAir = record['First Air Date']
  if (typeof firstAir === 'string' && firstAir > watched) {
    record['First Air Date'] = watched
    record['First Air Year'] = Number(watched.slice(0, 4))
  }
  const last = record['Last Episode Air Date']
  if (state === 'completed' && typeof last === 'string' && last > watched)
    record['Last Episode Air Date'] = watched
}

// Continue Watching's "New episodes" tag needs an in-progress show whose last episode aired after
// it was last watched: the most recent dated, aired, in-progress show watched before DEMO_TODAY —
// a Returning Series one when there is one, else it becomes Returning Series, so the dates stay
// believable (a still-running show) — gets its last episode the day after (≤ DEMO_TODAY, after its
// premiere). No RNG draw, so the rest of the seeded output is unchanged
function withNewEpisodes(shows: readonly Generated[]) {
  const candidates = shows.filter((show) => {
    const watched = show.record['Last Watched']
    return (
      show.state === 'inProgress' &&
      typeof watched === 'string' &&
      watched < DEMO_TODAY &&
      typeof show.record['Last Episode Air Date'] === 'string'
    )
  })
  const show =
    candidates.findLast((s) => s.record.Status === 'Returning Series') ?? candidates.at(-1)
  const watched = show?.record['Last Watched']
  const last = show?.record['Last Episode Air Date']
  if (!show || typeof watched !== 'string' || typeof last !== 'string') return
  show.record.Status = 'Returning Series'
  if (last <= watched) show.record['Last Episode Air Date'] = isoOf(dayOf(watched) + 1)
}

/**
 * `count` fictional shows as header-keyed records, in watch order (last = most recently watched),
 * TV IDs from 1000. Up to 12 in progress and ~25 not started (a FINISHED_GENRES show is always
 * completed, a Planned / Pilot one never started, whatever its slot); not-started shows sort into
 * the first half, so the last 40 rows are all watched and carry Last Watched dates stepping back
 * from DEMO_TODAY (non-decreasing in row order), never before the show's premiere (or a completed
 * show's last episode); one dated in-progress show has new episodes (withNewEpisodes).
 * `reserved`: names already taken (the hand-written anchors).
 */
export function generateDemoShows(
  seed: number,
  count: number,
  reserved: ReadonlySet<string> = new Set()
): CsvRecord[] {
  const rng = makeRng(seed)
  // This many slots of each state, shuffled (Fisher–Yates) so they spread over the library
  // (generateOne may override a slot: FINISHED_GENRES → completed, Planned / Pilot → not started)
  const inProgress = Math.min(12, Math.floor(count / 10))
  const notStarted = Math.min(25, Math.floor(count / 6))
  const states: State[] = Array.from({ length: count }, (_, i) =>
    i < inProgress ? 'inProgress' : i < inProgress + notStarted ? 'notStarted' : 'completed'
  )
  for (let i = states.length - 1; i > 0; i--) {
    const j = rng.int(0, i)
    const a = states[i]
    const b = states[j]
    if (a === undefined || b === undefined) continue
    states[i] = b
    states[j] = a
  }

  const taken = new Set(reserved)
  const shows: Generated[] = []
  for (const [i, state] of states.entries()) {
    let name = title(rng)
    // Redraw while taken; past 50 draws, a numbered sequel name (deterministic all the same)
    for (let n = 1; taken.has(name) || FAMOUS_TITLES.has(name); n++)
      name = n <= 50 ? title(rng) : `${title(rng)} ${n}`
    taken.add(name)
    shows.push(generateOne(rng, 1000 + i, name, state))
  }
  shows.sort((a, b) => a.sortKey - b.sortKey)

  // The last 40 watched rows get Last Watched dates, stepping back from DEMO_TODAY
  let date = DEMO_TODAY
  let dated = 0
  for (let i = shows.length - 1; i >= 0 && dated < 40; i--) {
    const show = shows[i]
    if (show === undefined || show.state === 'notStarted') continue
    show.record['Last Watched'] = date
    capDates(show, date)
    date = daysBefore(date, rng.int(1, 9))
    dated++
  }
  withNewEpisodes(shows)
  return shows.map((s) => s.record)
}
