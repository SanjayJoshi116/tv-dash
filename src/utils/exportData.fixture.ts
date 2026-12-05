// fast-check arbitraries for export round-trip properties (v0.4.126): only values parseSeriesCsv can
// itself produce, and none that trip a notice (checkRow / unsafe poster) — so a round trip is exact
// equality with no warnings, with no normalization oracle. The one lossy case (a text that already
// starts with `'` + a formula character) is excluded here and pinned by an example test instead.
import fc from 'fast-check'
import type { TvSeries, TvData } from '../types/series'
import { isoDate, tvId as asTvId } from './series.fixture'
import type { PersonalData } from '../types/personal'
import { unguardCell } from './parseSeriesCsv'
import { parsePersonal } from './personal'

// Text the parser gives back unchanged: unicode graphemes plus the CSV / formula hazards
const rawText = fc.oneof(
  fc.string({ unit: 'grapheme', maxLength: 30 }),
  fc.constantFrom(
    'a "quoted" b',
    'x, y',
    'line1\nline2',
    'a\r\nb',
    ' padded ',
    '=1+1',
    '+x',
    '-x',
    '@x',
    '\tx',
    "'quoted",
    '"',
    'Ça va',
    '🎬'
  )
)
const text = rawText.filter((s) => unguardCell(s) === s)

// optString: null, or trimmed non-empty text that isn't N/A
const optText = fc.option(
  text.filter((s) => s !== '' && s.trim() === s && s.toUpperCase() !== 'N/A'),
  { nil: null }
)

// One list item: trimmed, non-blank, no comma (the separator)
const listItem = text.filter((s) => s !== '' && s.trim() === s && !s.includes(','))
const list = fc.uniqueArray(listItem, { maxLength: 5 })

// Finite numbers that print and read back exactly (no -0: it prints as "0")
const nonNegative = fc
  .oneof(fc.nat(100_000), fc.double({ min: 0, max: 1e12, noNaN: true, noDefaultInfinity: true }))
  .map((n) => n + 0)
const positiveOrNull = fc.option(
  fc.oneof(
    fc.integer({ min: 1, max: 100_000 }),
    fc.double({ min: Number.MIN_VALUE, max: 1e12, noNaN: true, noDefaultInfinity: true })
  ),
  { nil: null }
)

// Unknown (null) or a real YYYY-MM-DD date — never a bad-date notice
const arbIsoDate = fc
  .date({
    min: new Date('1900-01-01T00:00:00Z'),
    max: new Date('2099-12-31T00:00:00Z'),
    noInvalidDate: true,
  })
  .map((d) => isoDate(d.toISOString().slice(0, 10)))
const optDate = fc.option(arbIsoDate, { nil: null })

// A parser-reachable season in progress: episodes ≥ 1 and, with a count, fewer than it
const optPartialSeason = fc.option(
  fc
    .tuple(
      fc.integer({ min: 1, max: 1000 }),
      fc.integer({ min: 1, max: 60 }),
      fc.option(fc.integer({ min: 1, max: 60 }), { nil: null })
    )
    .map(([season, episodes, extra]) => ({
      season,
      episodes,
      total: extra == null ? null : episodes + extra,
    })),
  { nil: null }
)

const poster = fc.constantFrom(
  null,
  'https://image.tmdb.org/t/p/w500/abc.jpg',
  'https://image.tmdb.org/t/p/original/x%20y.png'
)

/** One show, TV ID fixed by the caller. Counts are consistent (no episodes-over-total / season-over-count). */
export const arbTvSeries = (tvId: number): fc.Arbitrary<TvSeries> =>
  fc
    .record({
      name: text,
      language: optText,
      seasons: fc.option(fc.integer({ min: 1, max: 1000 }), { nil: null }),
      episodeRuntime: positiveOrNull,
      firstAirYear: positiveOrNull,
      genres: list,
      creators: list,
      networks: list,
      status: text,
      totalEpisodes: nonNegative,
      lastEpisodeAirDate: optDate,
      popularity: nonNegative,
      voteCount: nonNegative,
      voteAverage: positiveOrNull,
      actors: list,
      keywords: list,
      firstAirDate: optDate,
      overview: optText,
      tagline: optText,
      posterUrl: poster,
      ageRating: optText,
      seasonsWatched: fc.uniqueArray(fc.integer({ min: 1, max: 1000 }), { maxLength: 6 }),
      episodesWatched: nonNegative,
      totalRuntimeWatched: nonNegative,
      lastWatched: optDate,
      partialSeason: optPartialSeason,
    })
    .map((s) => ({
      tvId: asTvId(tvId),
      ...s,
      episodesWatched:
        s.totalEpisodes > 0 && s.episodesWatched > s.totalEpisodes
          ? s.totalEpisodes
          : s.episodesWatched,
      seasonsWatched:
        s.seasons == null
          ? s.seasonsWatched
          : s.seasonsWatched.filter((n) => n <= (s.seasons as number)),
      // A season in progress beyond a known count is a season-over-count notice too (v0.4.184):
      // fold it into 1..seasons rather than dropping it, so the in-progress path keeps its coverage
      partialSeason:
        s.partialSeason != null && s.seasons != null && s.partialSeason.season > s.seasons
          ? { ...s.partialSeason, season: ((s.partialSeason.season - 1) % s.seasons) + 1 }
          : s.partialSeason,
    }))

/** A library: 0–8 shows with distinct TV IDs, in generated order. */
export const arbLibrary: fc.Arbitrary<TvData> = fc
  .uniqueArray(fc.integer({ min: 1, max: 1e9 }), { maxLength: 8 })
  .chain((ids) => fc.tuple(...ids.map(arbTvSeries)))

/** Personal marks for some of `rows` (notes are arbitrary text, formula-leading included). */
export const arbPersonal = (rows: TvData): fc.Arbitrary<PersonalData> =>
  fc
    .tuple(
      ...rows.map(() =>
        fc.option(
          fc.record({
            favorite: fc.boolean(),
            myRating: fc.option(fc.integer({ min: 1, max: 10 }), { nil: undefined }),
            dropped: fc.boolean(),
            notes: rawText,
          }),
          { nil: null }
        )
      )
    )
    .map((entries) =>
      parsePersonal(
        Object.fromEntries(
          rows.flatMap((s, i) => {
            const e = entries[i]
            return e
              ? [
                  [
                    String(s.tvId),
                    {
                      ...(e.favorite ? { favorite: true } : {}),
                      ...(e.myRating != null ? { myRating: e.myRating } : {}),
                      ...(e.dropped ? { dropped: true } : {}),
                      notes: e.notes,
                      updatedAt: 1,
                    },
                  ],
                ]
              : []
          })
        )
      )
    )
