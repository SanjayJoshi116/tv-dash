import { describe, it, expect } from 'vitest'
import {
  RELATIVE_SCALE_MIN_RATED,
  relativeRatingScale,
  showAccessibleName,
  avgEpisodeRuntime,
  ageRatingDistribution,
  avgRating,
  compareAscNullsLast,
  compareDescNullsLast,
  nextSeason,
  seasonInProgress,
  completionByGenre,
  completionRate,
  countBy,
  sumBy,
  findShow,
  genreDistribution,
  languageDistribution,
  languageName,
  uniqueNetworks,
  yearBounds,
  networkDistribution,
  ratingBuckets,
  seasonsWatchedDepth,
  showsByYear,
  isTopTenth,
  libraryRank,
  similarShows,
  similarReasonLabel,
  watchOrderNeighbors,
  statusDistribution,
  topActors,
  topByWatchTime,
  topCreators,
  topGenreByWatchTime,
  totalHoursWatched,
  uniqueGenres,
  watchTimeByDecade,
  watchTimeByYear,
} from './derive'
import { episodesLeft, minutesLeft, progressShare } from './progress'
import { buildSearchIndex, DEFAULT_FILTERS, filterAndSortShows } from './showFilters'
import { makeSeries, tvId } from './series.fixture'
import { FIXED_RATING_SCALE } from '../constants/colors'

describe('findShow', () => {
  const data = [makeSeries({ tvId: 1, name: 'One' }), makeSeries({ tvId: 12, name: 'Twelve' })]

  it('finds by canonical id', () => {
    expect(findShow(data, '1')?.name).toBe('One')
    expect(findShow(data, '12')?.name).toBe('Twelve')
  })

  it('rejects non-canonical spellings and missing ids', () => {
    for (const id of ['0x1', '1e0', '1.0', '01', ' 1', '1 ', '+1', '', '0', '-1', undefined]) {
      expect(findShow(data, id), String(id)).toBeUndefined()
    }
    expect(findShow(data, '99')).toBeUndefined()
  })
})

describe('totalHoursWatched', () => {
  it('sums runtime and converts to hours', () => {
    const data = [makeSeries({ totalRuntimeWatched: 120 }), makeSeries({ totalRuntimeWatched: 60 })]
    expect(totalHoursWatched(data)).toBe(3)
  })

  it('returns 0 for empty array', () => {
    expect(totalHoursWatched([])).toBe(0)
  })
})

describe('avgRating', () => {
  it('averages vote averages', () => {
    const data = [makeSeries({ voteAverage: 8 }), makeSeries({ voteAverage: 6 })]
    expect(avgRating(data)).toBe(7)
  })

  it('ignores unrated (null) shows', () => {
    const data = [makeSeries({ voteAverage: 8 }), makeSeries({ voteAverage: null })]
    expect(avgRating(data)).toBe(8)
  })

  it('returns null when nothing is rated', () => {
    expect(avgRating([])).toBeNull()
    expect(avgRating([makeSeries({ voteAverage: null })])).toBeNull()
  })
})

describe('uniqueGenres', () => {
  it('returns sorted unique genres', () => {
    const data = [
      makeSeries({ genres: ['Drama', 'Comedy'] }),
      makeSeries({ genres: ['Drama', 'Action'] }),
    ]
    expect(uniqueGenres(data)).toEqual(['Action', 'Comedy', 'Drama'])
  })

  it('returns empty for empty data', () => {
    expect(uniqueGenres([])).toEqual([])
  })
})

describe('sumBy', () => {
  it('sums weights per key, most first, ties by name; a show once per distinct key', () => {
    const data = [
      makeSeries({ genres: ['Drama', 'Drama', 'Crime'], totalRuntimeWatched: 100 }),
      makeSeries({ genres: ['Comedy'], totalRuntimeWatched: 150 }),
      makeSeries({ genres: ['Animation'], totalRuntimeWatched: 100 }),
    ]
    expect(
      sumBy(
        data,
        (s) => s.genres,
        (s) => s.totalRuntimeWatched
      )
    ).toEqual([
      { key: 'Comedy', value: 150 },
      { key: 'Animation', value: 100 },
      { key: 'Crime', value: 100 },
      { key: 'Drama', value: 100 },
    ])
    expect(
      sumBy(
        data,
        (s) => s.genres,
        (s) => s.totalRuntimeWatched,
        2
      ).map((r) => r.key)
    ).toEqual(['Comedy', 'Animation'])
  })

  it('skips zero / negative weights and null keys', () => {
    const data = [
      makeSeries({ status: 'Ended', totalRuntimeWatched: 0 }),
      makeSeries({ status: 'Ended', totalRuntimeWatched: -5 }),
      makeSeries({ status: '', totalRuntimeWatched: 30 }),
      makeSeries({ status: 'Canceled', totalRuntimeWatched: 30 }),
    ]
    expect(
      sumBy(
        data,
        (s) => s.status || null,
        (s) => s.totalRuntimeWatched
      )
    ).toEqual([{ key: 'Canceled', value: 30 }])
  })
})

describe('countBy', () => {
  it('counts per key, most first, ties by name (not CSV order)', () => {
    const data = [
      makeSeries({ genres: ['Zeta', 'Drama'] }),
      makeSeries({ genres: ['Alpha', 'Drama'] }),
    ]
    expect(countBy(data, (s) => s.genres)).toEqual([
      { key: 'Drama', value: 2 },
      { key: 'Alpha', value: 1 },
      { key: 'Zeta', value: 1 },
    ])
    expect(countBy([...data].reverse(), (s) => s.genres)).toEqual(countBy(data, (s) => s.genres))
  })

  it('counts a key once per show, skips null, takes a single string', () => {
    const data = [
      makeSeries({ status: 'Ended', genres: ['Drama', 'Drama'] }),
      makeSeries({ status: '', genres: [] }),
    ]
    expect(countBy(data, (s) => s.genres)).toEqual([{ key: 'Drama', value: 1 }])
    expect(countBy(data, (s) => s.status || null)).toEqual([{ key: 'Ended', value: 1 }])
  })

  it('is safe for prototype-like keys', () => {
    const data = [
      makeSeries({ genres: ['constructor', '__proto__', 'toString'] }),
      makeSeries({ genres: ['__proto__'] }),
    ]
    expect(countBy(data, (s) => s.genres)).toEqual([
      { key: '__proto__', value: 2 },
      { key: 'constructor', value: 1 },
      { key: 'toString', value: 1 },
    ])
  })

  it('n keeps the top n', () => {
    const data = [makeSeries({ genres: ['A', 'B', 'C'] }), makeSeries({ genres: ['C'] })]
    expect(countBy(data, (s) => s.genres, 2)).toEqual([
      { key: 'C', value: 2 },
      { key: 'A', value: 1 },
    ])
    expect(countBy(data, (s) => s.genres, 0)).toEqual([])
  })
})

describe('genreDistribution', () => {
  it('counts genres across shows', () => {
    const data = [makeSeries({ genres: ['Drama', 'Comedy'] }), makeSeries({ genres: ['Drama'] })]
    const result = genreDistribution(data)
    expect(result[0]).toEqual({ key: 'Drama', value: 2 })
    expect(result[1]).toEqual({ key: 'Comedy', value: 1 })
  })

  it('returns empty for empty data', () => {
    expect(genreDistribution([])).toEqual([])
  })
})

describe('ratingBuckets', () => {
  it('places shows in correct bucket', () => {
    const data = [makeSeries({ voteAverage: 7.5 }), makeSeries({ voteAverage: 8.9 })]
    const buckets = ratingBuckets(data)
    expect(buckets[7]!.value).toBe(1)
    expect(buckets[8]!.value).toBe(1)
  })

  it('skips unrated (null) shows', () => {
    const data = [makeSeries({ voteAverage: null })]
    const buckets = ratingBuckets(data)
    expect(buckets.every((b) => b.value === 0)).toBe(true)
  })

  it('returns 10 buckets', () => {
    expect(ratingBuckets([])).toHaveLength(10)
  })

  it('buckets by the displayed one-decimal rating (8.96 shows as 9.0)', () => {
    const buckets = ratingBuckets([
      makeSeries({ voteAverage: 8.96 }),
      makeSeries({ voteAverage: 8.94 }),
      makeSeries({ voteAverage: 10 }),
    ])
    expect(buckets[8]!.value).toBe(1)
    expect(buckets[9]!.value).toBe(2)
    expect(buckets.map((b) => [b.min, b.max])).toEqual([
      ...Array.from({ length: 9 }, (_, i) => [i, (i * 10 + 9) / 10]),
      [9, 10],
    ])
  })

  it("each band's count equals the Shows list for its rating range", () => {
    const ratings = [0.1, 0.94, 0.96, 4.95, 5, 7.45, 7.96, 8.9, 8.94, 8.95, 9, 9.99, 10, null]
    const data = ratings.map((voteAverage, i) => makeSeries({ tvId: i + 1, voteAverage }))
    const index = buildSearchIndex(data)
    for (const b of ratingBuckets(data)) {
      expect(
        filterAndSortShows(data, { ...DEFAULT_FILTERS, rating: [b.min, b.max] }, index).shows,
        b.key
      ).toHaveLength(b.value)
    }
  })
})

describe('showsByYear', () => {
  it('groups by first air year', () => {
    const data = [
      makeSeries({ firstAirYear: 2020 }),
      makeSeries({ firstAirYear: 2021 }),
      makeSeries({ firstAirYear: 2020 }),
    ]
    const result = showsByYear(data)
    expect(result.find((r) => r.key === 2020)?.value).toBe(2)
    expect(result.find((r) => r.key === 2021)?.value).toBe(1)
  })

  it('skips unknown (null) years', () => {
    expect(
      showsByYear([makeSeries({ firstAirYear: null }), makeSeries({ firstAirYear: 2020 })])
    ).toEqual([{ key: 2020, value: 1 }])
  })

  it('sorts by year ascending', () => {
    const data = [makeSeries({ firstAirYear: 2022 }), makeSeries({ firstAirYear: 2018 })]
    const result = showsByYear(data)
    expect(result[0]!.key).toBe(2018)
  })
})

describe('topByWatchTime', () => {
  it('returns top n by runtime', () => {
    const data = [
      makeSeries({ totalRuntimeWatched: 100, name: 'A' }),
      makeSeries({ totalRuntimeWatched: 500, name: 'B' }),
      makeSeries({ totalRuntimeWatched: 300, name: 'C' }),
    ]
    const result = topByWatchTime(data, 2)
    expect(result[0]!.name).toBe('B')
    expect(result[1]!.name).toBe('C')
    expect(result).toHaveLength(2)
  })
})

describe('networkDistribution', () => {
  it('counts networks and slices to n', () => {
    const data = [
      makeSeries({ networks: ['Netflix', 'HBO'] }),
      makeSeries({ networks: ['Netflix'] }),
    ]
    const result = networkDistribution(data, 1)
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({ key: 'Netflix', value: 2 })
  })
})

describe('statusDistribution', () => {
  it('counts statuses', () => {
    const data = [
      makeSeries({ status: 'Ended' }),
      makeSeries({ status: 'Ended' }),
      makeSeries({ status: 'Returning Series' }),
    ]
    const result = statusDistribution(data)
    expect(result[0]).toEqual({ key: 'Ended', value: 2 })
  })

  it('skips a blank status; equal counts in name order', () => {
    const data = [
      makeSeries({ status: 'Returning Series' }),
      makeSeries({ status: '' }),
      makeSeries({ status: 'Ended' }),
    ]
    expect(statusDistribution(data)).toEqual([
      { key: 'Ended', value: 1 },
      { key: 'Returning Series', value: 1 },
    ])
  })
})

describe('completionRate', () => {
  it('calculates percentage of episodes watched', () => {
    const data = [
      makeSeries({ totalEpisodes: 10, episodesWatched: 5 }),
      makeSeries({ totalEpisodes: 10, episodesWatched: 10 }),
    ]
    expect(completionRate(data)).toBe(75)
  })

  it('returns 0 when no episodes', () => {
    expect(completionRate([])).toBe(0)
  })
})

describe('topGenreByWatchTime', () => {
  it('returns genre with most watch time', () => {
    const data = [
      makeSeries({ genres: ['Drama'], totalRuntimeWatched: 500 }),
      makeSeries({ genres: ['Comedy'], totalRuntimeWatched: 100 }),
    ]
    expect(topGenreByWatchTime(data)).toBe('Drama')
  })

  it('returns dash for empty data', () => {
    expect(topGenreByWatchTime([])).toBe('–')
  })

  it('a tie → alphabetical, whatever the row order', () => {
    const data = [
      makeSeries({ genres: ['Drama'], totalRuntimeWatched: 6000 }),
      makeSeries({ genres: ['Comedy'], totalRuntimeWatched: 6000 }),
    ]
    expect(topGenreByWatchTime(data)).toBe('Comedy')
    expect(topGenreByWatchTime([...data].reverse())).toBe('Comedy')
  })

  it('prototype-like genre names are plain keys (a Map)', () => {
    const data = [
      makeSeries({ genres: ['constructor', 'toString'], totalRuntimeWatched: 100 }),
      makeSeries({ genres: ['__proto__'], totalRuntimeWatched: 300 }),
      makeSeries({ genres: ['toString'], totalRuntimeWatched: 150 }),
    ]
    expect(topGenreByWatchTime(data)).toBe('__proto__')
    expect(topGenreByWatchTime(data.slice(0, 1).concat(data[2]!))).toBe('toString')
  })
})

describe('watchTimeByDecade', () => {
  it('groups by decade', () => {
    const data = [
      makeSeries({ firstAirYear: 1995, totalRuntimeWatched: 600 }),
      makeSeries({ firstAirYear: 1998, totalRuntimeWatched: 600 }),
      makeSeries({ firstAirYear: 2005, totalRuntimeWatched: 120 }),
    ]
    const result = watchTimeByDecade(data)
    expect(result.find((r) => r.key === '1990s')?.value).toBe(20)
    expect(result.find((r) => r.key === '2000s')?.value).toBe(2)
  })

  it('rows carry the decade years, sorted by decade', () => {
    const data = [
      makeSeries({ firstAirYear: 2005, totalRuntimeWatched: 60 }),
      makeSeries({ firstAirYear: 1995, totalRuntimeWatched: 60 }),
    ]
    expect(watchTimeByDecade(data).map((r) => [r.key, r.from, r.to])).toEqual([
      ['1990s', 1990, 1999],
      ['2000s', 2000, 2009],
    ])
  })
})

describe('watchTimeByYear', () => {
  it('sums watch time per year', () => {
    const data = [
      makeSeries({ firstAirYear: 2020, totalRuntimeWatched: 120 }),
      makeSeries({ firstAirYear: 2020, totalRuntimeWatched: 60 }),
    ]
    const result = watchTimeByYear(data)
    expect(result.find((r) => r.key === 2020)?.value).toBe(3)
  })
})

describe('completionByGenre', () => {
  it('calculates per-genre completion rate', () => {
    const data = [
      makeSeries({ genres: ['Drama'], totalEpisodes: 10, episodesWatched: 5 }),
      makeSeries({ genres: ['Drama'], totalEpisodes: 10, episodesWatched: 10 }),
    ]
    const result = completionByGenre(data)
    expect(result.find((r) => r.key === 'Drama')?.value).toBe(75)
  })

  it('prototype-like genre names are plain keys (a Map)', () => {
    const data = [
      makeSeries({ genres: ['constructor', '__proto__'], totalEpisodes: 10, episodesWatched: 10 }),
      makeSeries({ genres: ['toString', '__proto__'], totalEpisodes: 10, episodesWatched: 0 }),
    ]
    expect(completionByGenre(data)).toEqual([
      { key: 'constructor', value: 100 },
      { key: '__proto__', value: 50 },
      { key: 'toString', value: 0 },
    ])
  })
})

describe('topActors', () => {
  it('returns actors by show count', () => {
    const data = [makeSeries({ actors: ['Alice', 'Bob'] }), makeSeries({ actors: ['Alice'] })]
    const result = topActors(data, 1)
    expect(result[0]).toEqual({ key: 'Alice', value: 2 })
  })
})

describe('topCreators', () => {
  it('returns creators by show count', () => {
    const data = [makeSeries({ creators: ['Alice', 'Bob'] }), makeSeries({ creators: ['Alice'] })]
    const result = topCreators(data, 1)
    expect(result[0]).toEqual({ key: 'Alice', value: 2 })
  })
})

describe('languageDistribution', () => {
  it('maps known codes to display names', () => {
    const data = [makeSeries({ language: 'en' }), makeSeries({ language: 'ja' })]
    const result = languageDistribution(data)
    expect(result.find((r) => r.key === 'English')?.value).toBe(1)
    expect(result.find((r) => r.key === 'Japanese')?.value).toBe(1)
    expect(result.find((r) => r.key === 'Japanese')?.code).toBe('ja')
  })

  it('breaks ties by the displayed name, before the top-n cut', () => {
    const data = [makeSeries({ language: 'zh' }), makeSeries({ language: 'en' })]
    expect(languageDistribution(data).map((r) => r.key)).toEqual(['Chinese', 'English'])
    expect(languageDistribution(data, 1).map((r) => r.code)).toEqual(['zh'])
  })

  it('uppercases unknown codes', () => {
    const data = [makeSeries({ language: 'xx' })]
    expect(languageDistribution(data)).toEqual([{ key: 'XX', value: 1, code: 'xx' }])
  })

  it('excludes unknown (null) language', () => {
    const data = [makeSeries({ language: null })]
    expect(languageDistribution(data)).toEqual([])
  })
})

describe('ageRatingDistribution', () => {
  it('counts age ratings', () => {
    const data = [makeSeries({ ageRating: 'TV-14' }), makeSeries({ ageRating: 'TV-MA' })]
    const result = ageRatingDistribution(data)
    expect(result.find((r) => r.key === 'TV-14')?.value).toBe(1)
    expect(result.find((r) => r.key === 'TV-MA')?.value).toBe(1)
  })

  it('excludes unknown (null) age rating', () => {
    const data = [makeSeries({ ageRating: null })]
    expect(ageRatingDistribution(data)).toEqual([])
  })
})

describe('seasonsWatchedDepth', () => {
  it('buckets shows by seasons watched count', () => {
    const data = [
      makeSeries({ seasonsWatched: [1] }),
      makeSeries({ seasonsWatched: [1, 2] }),
      makeSeries({ seasonsWatched: [1, 2, 3] }),
      makeSeries({ seasonsWatched: [1, 2, 3, 4, 5] }),
    ]
    const result = seasonsWatchedDepth(data)
    expect(result).toEqual([
      { key: '1 season', value: 1 },
      { key: '2 seasons', value: 1 },
      { key: '3 seasons', value: 1 },
      { key: '4+ seasons', value: 1 },
    ])
  })

  it('excludes shows with no seasons watched', () => {
    const data = [makeSeries({ seasonsWatched: [] })]
    const result = seasonsWatchedDepth(data)
    expect(result.every((b) => b.value === 0)).toBe(true)
  })

  it('keeps fixed bucket order regardless of input order', () => {
    const data = [makeSeries({ seasonsWatched: [1, 2, 3, 4] }), makeSeries({ seasonsWatched: [1] })]
    const result = seasonsWatchedDepth(data)
    expect(result.map((b) => b.key)).toEqual(['1 season', '2 seasons', '3 seasons', '4+ seasons'])
  })
})

describe('count maps ignore Object.prototype keys', () => {
  it('counts a "constructor" status like any other', () => {
    expect(statusDistribution([makeSeries({ status: 'constructor' })])).toEqual([
      { key: 'constructor', value: 1 },
    ])
  })
  it('completionByGenre handles "constructor" / "__proto__" genres without touching prototypes', () => {
    const data = [
      makeSeries({ genres: ['constructor', '__proto__'], episodesWatched: 5, totalEpisodes: 10 }),
    ]
    expect(
      completionByGenre(data)
        .map((d) => d.key)
        .sort()
    ).toEqual(['__proto__', 'constructor'])
    expect(({} as Record<string, unknown>).watched).toBeUndefined()
    expect((Object as unknown as Record<string, unknown>).watched).toBeUndefined()
  })
})

describe('compareDescNullsLast', () => {
  it('sorts descending with nulls last', () => {
    expect([3, null, 9, 1, null].sort(compareDescNullsLast)).toEqual([9, 3, 1, null, null])
  })
})

describe('languageDistribution own-key lookup', () => {
  it('does not resolve inherited keys as language names', () => {
    expect(languageDistribution([makeSeries({ language: 'constructor' })])).toEqual([
      { key: 'CONSTRUCTOR', value: 1, code: 'constructor' },
    ])
  })
})

describe('time left', () => {
  it('10 × 50min with 6 watched → 4 episodes, 200 minutes', () => {
    const s = makeSeries({ totalEpisodes: 10, episodesWatched: 6, episodeRuntime: 50 })
    expect(episodesLeft(s)).toBe(4)
    expect(minutesLeft(s)).toBe(200)
  })

  it('unknown runtime → null minutes, episodes still counted', () => {
    const s = makeSeries({ totalEpisodes: 10, episodesWatched: 6, episodeRuntime: null })
    expect(episodesLeft(s)).toBe(4)
    expect(minutesLeft(s)).toBeNull()
  })

  it('over-watched → 0, never negative', () => {
    const s = makeSeries({ totalEpisodes: 5, episodesWatched: 8, episodeRuntime: 30 })
    expect(episodesLeft(s)).toBe(0)
    expect(minutesLeft(s)).toBe(0)
  })

  it('negative watched count → counts as 0 watched, never more than the total', () => {
    const s = makeSeries({ totalEpisodes: 8, episodesWatched: -2, episodeRuntime: 20 })
    expect(episodesLeft(s)).toBe(8)
    expect(minutesLeft(s)).toBe(160)
  })

  it('unknown total → progressShare 1 when something is watched, else null', () => {
    expect(progressShare(makeSeries({ totalEpisodes: 0, episodesWatched: 3 }))).toBe(1)
    expect(progressShare(makeSeries({ totalEpisodes: 0, episodesWatched: 0 }))).toBeNull()
  })
})

describe('nextSeason', () => {
  it('first gap in watched seasons', () => {
    expect(nextSeason(makeSeries({ seasons: 5, seasonsWatched: [1, 2, 4] }))).toBe(3)
  })

  it('none watched → 1', () => {
    expect(nextSeason(makeSeries({ seasons: 3, seasonsWatched: [] }))).toBe(1)
  })

  it('all watched → null', () => {
    expect(nextSeason(makeSeries({ seasons: 3, seasonsWatched: [1, 2, 3] }))).toBeNull()
  })

  it('unknown season count → null', () => {
    expect(nextSeason(makeSeries({ seasons: null, seasonsWatched: [1] }))).toBeNull()
  })

  it('the season in progress comes first, even past an earlier gap or with an unknown count', () => {
    const partialSeason = { season: 3, episodes: 5, total: 8 }
    expect(nextSeason(makeSeries({ seasons: 5, seasonsWatched: [2], partialSeason }))).toBe(3)
    expect(nextSeason(makeSeries({ seasons: null, seasonsWatched: [1, 2], partialSeason }))).toBe(3)
    // Inconsistent (also listed as watched): ignored, the usual rule applies
    expect(nextSeason(makeSeries({ seasons: 4, seasonsWatched: [1, 2, 3], partialSeason }))).toBe(4)
  })

  it('seasonInProgress: none when also watched or beyond a known season count', () => {
    const partialSeason = { season: 9, episodes: 2, total: null }
    expect(seasonInProgress(makeSeries({ seasons: null, partialSeason }))).toBe(partialSeason)
    expect(
      seasonInProgress(makeSeries({ seasons: 4, seasonsWatched: [1, 2, 3, 4], partialSeason }))
    ).toBeNull()
    expect(
      nextSeason(makeSeries({ seasons: 4, seasonsWatched: [1, 2, 3, 4], partialSeason }))
    ).toBeNull()
    expect(seasonInProgress(makeSeries({ seasonsWatched: [9], partialSeason }))).toBeNull()
  })
})

describe('compareAscNullsLast', () => {
  it('sorts ascending with nulls last', () => {
    expect([3, null, 1, 2, null].sort(compareAscNullsLast)).toEqual([1, 2, 3, null, null])
  })
})

describe('similarShows', () => {
  // No accidental overlap: every fixture field that counts is set explicitly
  const show = (tvId: number, o: Partial<Parameters<typeof makeSeries>[0]> = {}) =>
    makeSeries({
      tvId,
      name: `S${tvId}`,
      genres: [],
      keywords: [],
      creators: [],
      networks: [],
      voteAverage: 7,
      ...o,
    })
  const target = show(1, {
    genres: ['Drama', 'Crime'],
    keywords: ['heist', 'family'],
    creators: ['Ann'],
    networks: ['HBO'],
  })
  const names = (r: ReturnType<typeof similarShows>) => r.map((x) => x.show.name)

  it('excludes the target and shows with no overlap', () => {
    const data = [
      target,
      show(2, { genres: ['Comedy'], keywords: ['space'] }),
      show(3, { genres: ['Drama'] }),
    ]
    expect(names(similarShows(target, data))).toEqual(['S3'])
    expect(similarShows(target, [target, show(2, { genres: ['Comedy'] })])).toEqual([])
  })

  it('ranks a related show (genres, keywords, creator) before a one-genre match', () => {
    const related = show(2, { genres: ['Drama', 'Crime'], keywords: ['heist'], creators: ['Ann'] })
    const loose = show(3, { genres: ['Drama', 'Comedy'], voteAverage: 9.9 })
    expect(names(similarShows(target, [target, loose, related]))).toEqual(['S2', 'S3'])
  })

  it('creator bonus beats network bonus and genre-only', () => {
    const byCreator = show(2, { genres: ['Drama', 'Comedy'], creators: ['Ann'] })
    const byNetwork = show(3, { genres: ['Drama', 'Comedy'], networks: ['HBO'] })
    const genreOnly = show(4, { genres: ['Drama', 'Comedy'], voteAverage: 9.9 })
    expect(names(similarShows(target, [target, genreOnly, byNetwork, byCreator]))).toEqual([
      'S2',
      'S3',
      'S4',
    ])
  })

  it('matches on genres when a show has no keywords', () => {
    const noKeywords = show(2, { genres: ['Crime'] })
    expect(names(similarShows(target, [target, noKeywords]))).toEqual(['S2'])
  })

  it('breaks ties by rating (unknown last), then most recent row first', () => {
    const data = [
      target,
      show(2, { genres: ['Drama'], voteAverage: null }),
      show(3, { genres: ['Drama'], voteAverage: 8.1 }),
      show(4, { genres: ['Drama'], voteAverage: 7 }),
      show(5, { genres: ['Drama'], voteAverage: 7 }),
    ]
    expect(names(similarShows(target, data))).toEqual(['S3', 'S5', 'S4', 'S2'])
  })

  it('limits to n and is stable across calls', () => {
    const data = [
      target,
      ...Array.from({ length: 10 }, (_, i) => show(i + 2, { genres: ['Drama'] })),
    ]
    expect(similarShows(target, data)).toHaveLength(6)
    expect(similarShows(target, data, 2)).toHaveLength(2)
    expect(names(similarShows(target, data))).toEqual(names(similarShows(target, data)))
  })

  it('treats inherited-key strings as plain values', () => {
    const odd = show(1, { genres: ['constructor'], keywords: ['toString', '__proto__'] })
    const other = show(2, { genres: ['Drama'], keywords: ['hasOwnProperty'] })
    expect(similarShows(odd, [odd, other])).toEqual([])
    const same = show(3, { keywords: ['toString'] })
    expect(names(similarShows(odd, [odd, other, same]))).toEqual(['S3'])
  })

  it('returns the reasons: creator / network in common, shared distinct genre / keyword counts', () => {
    const s2 = show(2, {
      genres: ['Drama', 'Crime', 'Crime'],
      keywords: ['heist', 'family', 'space'],
      creators: ['Ann', 'Bo'],
      networks: ['AMC'],
    })
    expect(similarShows(target, [target, s2])[0]?.reasons).toEqual({
      creator: true,
      genres: 2,
      keywords: 2,
      network: false,
    })
  })

  it('no suggestion has empty reasons', () => {
    const data = [
      target,
      show(2, { genres: ['Drama'] }),
      show(3, { keywords: ['heist'] }),
      show(4, { creators: ['Ann'] }),
      show(5, { networks: ['HBO'] }),
      show(6, { genres: ['Comedy'] }),
    ]
    const result = similarShows(target, data)
    expect(result).toHaveLength(4)
    for (const { reasons } of result) expect(similarReasonLabel(reasons)).not.toBe('')
  })
})

describe('similarReasonLabel', () => {
  const r = (o: Partial<Parameters<typeof similarReasonLabel>[0]>) => ({
    creator: false,
    genres: 0,
    keywords: 0,
    network: false,
    ...o,
  })

  it('first two reasons in fixed order: creator, genres, keywords, network', () => {
    expect(similarReasonLabel(r({ creator: true, genres: 2, keywords: 3, network: true }))).toBe(
      'Same creator · 2 shared genres'
    )
    expect(similarReasonLabel(r({ keywords: 3, network: true, genres: 1 }))).toBe(
      '1 shared genre · 3 shared keywords'
    )
    expect(similarReasonLabel(r({ keywords: 1, network: true }))).toBe(
      '1 shared keyword · Same network'
    )
    expect(similarReasonLabel(r({ network: true }))).toBe('Same network')
    expect(similarReasonLabel(r({}))).toBe('')
  })
})

describe('watchOrderNeighbors', () => {
  const data = [1, 2, 3].map((tvId) => makeSeries({ tvId, name: `S${tvId}` }))

  it('first show: no before', () => {
    expect(watchOrderNeighbors(data, tvId(1))).toEqual({
      position: 1,
      total: 3,
      before: null,
      after: data[1],
    })
  })

  it('middle show: both neighbours', () => {
    expect(watchOrderNeighbors(data, tvId(2))).toEqual({
      position: 2,
      total: 3,
      before: data[0],
      after: data[2],
    })
  })

  it('last (most recent) show: no after', () => {
    expect(watchOrderNeighbors(data, tvId(3))).toEqual({
      position: 3,
      total: 3,
      before: data[1],
      after: null,
    })
  })

  it('single row: neither', () => {
    expect(watchOrderNeighbors([data[0]!], tvId(1))).toEqual({
      position: 1,
      total: 1,
      before: null,
      after: null,
    })
  })

  it('unknown id → null', () => {
    expect(watchOrderNeighbors(data, tvId(99))).toBeNull()
    expect(watchOrderNeighbors([], tvId(1))).toBeNull()
  })
})

describe('libraryRank', () => {
  const rated = (tvId: number, voteAverage: number | null) => makeSeries({ tvId, voteAverage })
  const rating = (s: { voteAverage: number | null }) => s.voteAverage

  it('rank 1, middle, last', () => {
    const data = [rated(1, 9), rated(2, 7), rated(3, 5)]
    expect(libraryRank(data, data[0]!, rating)).toEqual({ rank: 1, of: 3 })
    expect(libraryRank(data, data[1]!, rating)?.rank).toBe(2)
    expect(libraryRank(data, data[2]!, rating)).toEqual({ rank: 3, of: 3 })
  })

  it('ties share a rank (1, 1, 3)', () => {
    const data = [rated(1, 8), rated(2, 8), rated(3, 6)]
    expect(data.map((s) => libraryRank(data, s, rating)?.rank)).toEqual([1, 1, 3])
  })

  it("own value unknown → null; others' unknowns not counted", () => {
    const data = [rated(1, null), rated(2, 7), rated(3, null), rated(4, 5)]
    expect(libraryRank(data, data[0]!, rating)).toBeNull()
    expect(libraryRank(data, data[3]!, rating)).toEqual({ rank: 2, of: 2 })
  })

  it('0 is a known value', () => {
    const data = [
      makeSeries({ tvId: 1, totalRuntimeWatched: 0 }),
      makeSeries({ tvId: 2, totalRuntimeWatched: 60 }),
    ]
    expect(libraryRank(data, data[0]!, (s) => s.totalRuntimeWatched)).toEqual({ rank: 2, of: 2 })
  })

  it('isTopTenth: within ceil(10%), only with ≥ 10 known values', () => {
    expect(isTopTenth({ rank: 3, of: 150 })).toBe(true)
    expect(isTopTenth({ rank: 15, of: 150 })).toBe(true)
    expect(isTopTenth({ rank: 16, of: 150 })).toBe(false)
    expect(isTopTenth({ rank: 1, of: 6 })).toBe(false)
    expect(isTopTenth({ rank: 1, of: 10 })).toBe(true)
    expect(isTopTenth(null)).toBe(false)
  })
})

describe('languageName', () => {
  it('names any ISO code, not just a fixed list', () => {
    expect(languageName('ko')).toBe('Korean')
    expect(languageName('en')).toBe('English')
    expect(languageName('tr')).toBe('Turkish')
    expect(languageName('da')).toBe('Danish')
  })

  it('uppercases unknown, malformed and inherited-key codes', () => {
    expect(languageName('qq')).toBe('QQ') // well-formed, no name → echoed by Intl
    expect(languageName('x!')).toBe('X!') // RangeError
    expect(languageName('constructor')).toBe('CONSTRUCTOR')
  })
})

describe('yearBounds', () => {
  it('min / max of known years, null when none known', () => {
    expect(
      yearBounds([
        makeSeries({ firstAirYear: 2005 }),
        makeSeries({ firstAirYear: null }),
        makeSeries({ firstAirYear: 1994 }),
      ])
    ).toEqual([1994, 2005])
    expect(yearBounds([makeSeries({ firstAirYear: null })])).toBeNull()
    expect(yearBounds([])).toBeNull()
  })
})

describe('uniqueNetworks', () => {
  it('most shows first, ties by name, a show counted once per network', () => {
    const data = [
      makeSeries({ networks: ['HBO', 'HBO'] }),
      makeSeries({ networks: ['AMC', 'Netflix'] }),
      makeSeries({ networks: ['Netflix'] }),
      makeSeries({ networks: [] }),
    ]
    expect(uniqueNetworks(data)).toEqual(['Netflix', 'AMC', 'HBO'])
  })
})
describe('showAccessibleName', () => {
  it('name, year, displayed rating, progress', () => {
    expect(
      showAccessibleName(
        makeSeries({
          name: 'Breaking Bad',
          firstAirYear: 2008,
          voteAverage: 8.94,
          episodesWatched: 62,
          totalEpisodes: 62,
        })
      )
    ).toBe('Breaking Bad, 2008, rated 8.9, 62 of 62 episodes watched')
  })

  it('leaves out unknown year / rating and a zero total', () => {
    expect(
      showAccessibleName(
        makeSeries({
          name: 'X',
          firstAirYear: null,
          voteAverage: null,
          episodesWatched: 3,
          totalEpisodes: 0,
        })
      )
    ).toBe('X')
    expect(
      showAccessibleName(
        makeSeries({
          name: 'X',
          firstAirYear: null,
          voteAverage: 7,
          episodesWatched: 0,
          totalEpisodes: 10,
        })
      )
    ).toBe('X, rated 7.0, 0 of 10 episodes watched')
  })

  it('blank name → Untitled show', () => {
    expect(
      showAccessibleName(
        makeSeries({ name: '', firstAirYear: 2001, voteAverage: null, totalEpisodes: 0 })
      )
    ).toBe('Untitled show, 2001')
  })
})

describe('avgEpisodeRuntime', () => {
  it('mean of known runtimes, rounded', () => {
    expect(
      avgEpisodeRuntime([
        makeSeries({ episodeRuntime: 30 }),
        makeSeries({ episodeRuntime: 45 }),
        makeSeries({ episodeRuntime: null }),
      ])
    ).toBe(38)
  })

  it('none known / empty → null', () => {
    expect(avgEpisodeRuntime([makeSeries({ episodeRuntime: null })])).toBeNull()
    expect(avgEpisodeRuntime([])).toBeNull()
  })
})

describe('showAccessibleName with personal marks', () => {
  it('appends favorite / dropped', () => {
    const s = makeSeries({ name: 'Alpha', firstAirYear: null, voteAverage: null, totalEpisodes: 0 })
    expect(showAccessibleName(s, { favorite: true, dropped: true })).toBe(
      'Alpha, favorite, dropped'
    )
    expect(showAccessibleName(s, {})).toBe('Alpha')
  })
})

describe('relativeRatingScale', () => {
  // n shows, show i rated i / 10 (20 shows = 0.1 … 2.0)
  const rated = (n: number) =>
    Array.from({ length: n }, (_, i) => makeSeries({ tvId: i + 1, voteAverage: (i + 1) / 10 }))

  it('nearest-rank 75th / 10th percentile of the known ratings', () => {
    // 20 ratings 0.1 … 2.0: p75 = 15th value (1.5), p10 = 2nd value (0.2)
    expect(relativeRatingScale(rated(20))).toEqual({ high: 1.5, mid: 0.2 })
  })

  it('ignores unknown ratings (null)', () => {
    const data = [
      ...rated(20),
      makeSeries({ tvId: 99, voteAverage: null }),
      makeSeries({ tvId: 100, voteAverage: null }),
    ]
    expect(relativeRatingScale(data)).toEqual({ high: 1.5, mid: 0.2 })
  })

  it(`fewer than ${RELATIVE_SCALE_MIN_RATED} rated shows → the fixed scale`, () => {
    const data = [
      ...rated(RELATIVE_SCALE_MIN_RATED - 1),
      makeSeries({ tvId: 999, voteAverage: null }),
    ]
    expect(relativeRatingScale(data)).toBe(FIXED_RATING_SCALE)
    expect(relativeRatingScale([])).toBe(FIXED_RATING_SCALE)
  })

  it('CSV order does not matter', () => {
    expect(relativeRatingScale(rated(20).reverse())).toEqual({ high: 1.5, mid: 0.2 })
  })

  it('same array → same object; a new array is computed again', () => {
    const data = rated(25)
    expect(relativeRatingScale(data)).toBe(relativeRatingScale(data))
    expect(relativeRatingScale([...data])).not.toBe(relativeRatingScale(data))
  })
})
