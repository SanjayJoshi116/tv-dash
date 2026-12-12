import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, vi } from 'vitest'
import {
  CSV_COLUMNS,
  PARTIAL_ROWS,
  checkRow,
  formatPartialSeason,
  parsePartialSeason,
  parseSeriesCsv,
  summarizeWarnings,
  unguardCell,
  warningLevel,
} from './parseSeriesCsv'
import { makeSeries } from './series.fixture'
import { VALID_CSV, VALID_ROW, csv, withId } from './parseSeriesCsv.fixture'
import { rowsCsv } from './parseWorker.fixture'

/** `FIELDNAMES = [ … ]` from the generator core (tools/tvdash_gen/core.py); [] when the block is missing (the length guard fails). */
function readGeneratorFieldnames(): string[] {
  const py = readFileSync(
    fileURLToPath(new URL('../../tools/tvdash_gen/core.py', import.meta.url)),
    'utf8'
  )
  const body = /^FIELDNAMES = \[([\s\S]*?)^\]/m.exec(py)?.[1] ?? ''
  return [...body.matchAll(/["']([^"']*)["']/g)].map((m) => m[1] ?? '')
}

describe('parseSeriesCsv', () => {
  it('maps a valid row', () => {
    const { rows, warnings } = parseSeriesCsv(VALID_CSV)
    expect(warnings).toEqual([])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      tvId: 1,
      name: 'Breaking Bad',
      voteAverage: 9.5,
      episodeRuntime: 47,
      genres: ['Drama', 'Crime'],
      seasonsWatched: [1],
      totalRuntimeWatched: 2914,
    })
  })

  it('dedupes list fields (a name listed twice counts once in charts)', () => {
    const { rows } = parseSeriesCsv(
      csv(VALID_ROW.replace('"Drama,Crime"', '"Drama, Crime,Drama ,"'))
    )
    expect(rows[0]!.genres).toEqual(['Drama', 'Crime'])
  })

  it('throws when required columns are missing', () => {
    expect(() => parseSeriesCsv('ID,Title\n1,Show A')).toThrow('CSV missing required columns')
  })

  it('skips a malformed row with a warning instead of failing the whole file', () => {
    const { rows, warnings } = parseSeriesCsv(csv(VALID_ROW, '2,Broken Row,en'))
    expect(rows.map((s) => s.name)).toEqual(['Breaking Bad'])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toMatchObject({ record: 2, name: null, tvId: null, reason: 'field-count' })
    // Same text as before warnings were structured (saved dismissals hash it)
    expect(warnings[0]!.message).toMatch(/^tv_series\.csv: skipped record 2 — /)
  })

  it('treats a broken quote as fatal instead of silently swallowing later rows', () => {
    expect(() =>
      parseSeriesCsv(csv(VALID_ROW.replace('"Drama,Crime"', '"Drama,Crime'), withId('2')))
    ).toThrow('CSV parse error')
  })

  it('skips rows with a blank or invalid TV ID', () => {
    const { rows, warnings } = parseSeriesCsv(csv(VALID_ROW, withId(''), withId('abc')))
    expect(rows.map((s) => s.tvId)).toEqual([1])
    expect(warnings).toHaveLength(2)
    expect(warnings[0]).toMatchObject({
      record: 2,
      name: 'Breaking Bad',
      tvId: null,
      reason: 'invalid-id',
    })
    expect(warnings[0]!.message).toBe(
      'tv_series.csv: skipped record 2 (Breaking Bad) — invalid TV ID'
    )
  })

  it('skips a TV ID past 2^53 (parseTvId could never open it)', () => {
    const { rows, warnings } = parseSeriesCsv(csv(VALID_ROW, withId('9007199254740993')))
    expect(rows.map((s) => s.tvId)).toEqual([1])
    expect(warnings.map((w) => w.reason)).toEqual(['invalid-id'])
  })

  it('numbers records by data row, not file line, when an earlier field spans lines', () => {
    const multiline = VALID_ROW.replace('A chemistry teacher', '"A chemistry\nteacher"')
    const { rows, warnings } = parseSeriesCsv(csv(multiline, '2,Broken Row,en'))
    expect(rows[0]!.overview).toBe('A chemistry\nteacher')
    expect(warnings[0]!.record).toBe(2)
  })

  it('skips duplicate TV IDs, keeping the first', () => {
    const { rows, warnings } = parseSeriesCsv(
      csv(VALID_ROW, VALID_ROW.replace('Breaking Bad', 'Dupe'))
    )
    expect(rows.map((s) => s.name)).toEqual(['Breaking Bad'])
    expect(warnings).toEqual([
      {
        record: 2,
        name: 'Dupe',
        tvId: 1,
        reason: 'duplicate-id',
        message: 'tv_series.csv: skipped record 2 (Dupe) — duplicate TV ID 1',
      },
    ])
  })

  it('names a row without a Name "unnamed" in the message', () => {
    const { warnings } = parseSeriesCsv(csv(VALID_ROW, withId('x').replace('Breaking Bad', '')))
    expect(warnings[0]!.name).toBeNull()
    expect(warnings[0]!.message).toBe('tv_series.csv: skipped record 2 (unnamed) — invalid TV ID')
  })

  it('summarizes warnings by reason in a fixed order', () => {
    const { warnings } = parseSeriesCsv(csv(VALID_ROW, VALID_ROW, '2,Broken Row,en', VALID_ROW))
    expect(summarizeWarnings(warnings)).toEqual([
      { reason: 'field-count', count: 1 },
      { reason: 'duplicate-id', count: 2 },
    ])
    expect(summarizeWarnings([])).toEqual([])
  })

  it('throws when every data row is skipped', () => {
    expect(() => parseSeriesCsv(csv('2,Broken Row,en', '3,Also Broken,en'))).toThrow(
      'CSV has no valid rows — all 2 skipped'
    )
  })

  it('returns no rows (not an error) for an empty or header-only file', () => {
    expect(parseSeriesCsv('')).toEqual({ rows: [], warnings: [] })
    expect(parseSeriesCsv(csv())).toEqual({ rows: [], warnings: [] })
  })

  it('maps blank / 0 year, rating and seasons to null', () => {
    // VALID_ROW: seasons=5 (field 4), year=2008 (field 6), vote average=9.5 (field 15)
    const fields = VALID_ROW.replace('"Drama,Crime"', 'Drama').split(',')
    fields[3] = ''
    fields[5] = '0'
    fields[14] = '0'
    const [s] = parseSeriesCsv(csv(fields.join(','))).rows
    expect([s!.seasons, s!.firstAirYear, s!.voteAverage]).toEqual([null, null, null])
  })

  it('maps a fractional or absurd season count to null', () => {
    const { rows } = parseSeriesCsv(
      csv(
        VALID_ROW.replace(',en,5,', ',en,2.5,'),
        withId('2', VALID_ROW.replace(',en,5,', ',en,1e7,')),
        withId('3', VALID_ROW.replace(',en,5,', ',en,1000,'))
      )
    )
    expect(rows.map((r) => r.seasons)).toEqual([null, null, 1000])
  })

  it('maps a zero or negative episode runtime to null', () => {
    const { rows } = parseSeriesCsv(
      csv(VALID_ROW.replace(',47,', ',0,'), withId('2', VALID_ROW.replace(',47,', ',-5,')))
    )
    expect(rows.map((r) => r.episodeRuntime)).toEqual([null, null])
  })

  it('maps blank or N/A language / age rating to null', () => {
    const fields = VALID_ROW.replace('"Drama,Crime"', 'Drama').split(',')
    fields[2] = 'N/A'
    fields[21] = ''
    const [s] = parseSeriesCsv(csv(fields.join(','))).rows
    expect([s!.language, s!.ageRating]).toEqual([null, null])
  })

  it('dedupes seasons watched and keeps only positive integers', () => {
    const [s] = parseSeriesCsv(csv(VALID_ROW.replace(',TV-MA,1,', ',TV-MA,"2,1,2,0,-1,1.5",'))).rows
    expect(s!.seasonsWatched).toEqual([2, 1])
  })

  it('maps N/A or garbage runtime to null and keeps fractional numbers', () => {
    const row = (runtime: string, watched: string) =>
      VALID_ROW.replace(',47,', `,${runtime},`).replace(/,2914,,$/, `,${watched},,`)
    const { rows } = parseSeriesCsv(csv(row('N/A', '125.5'), withId('2', row('abc', 'x'))))
    expect(rows[0]!.episodeRuntime).toBeNull()
    expect(rows[0]!.totalRuntimeWatched).toBe(125.5)
    expect(rows[1]!.episodeRuntime).toBeNull()
    expect(rows[1]!.totalRuntimeWatched).toBe(0)
  })
})

// VALID_ROW: 62 of 62 episodes, 5 seasons, season 1 watched, First Air Date 2008-01-20
const field = (row: string, from: string, to: string) => {
  expect(row).toContain(from)
  return row.replace(from, to)
}

describe('notices (kept rows that look inconsistent)', () => {
  it('checkRow flags each contradiction once, and nothing for a consistent row', () => {
    expect(
      checkRow(
        makeSeries({ totalEpisodes: 10, episodesWatched: 10, seasons: 2, seasonsWatched: [1, 2] })
      )
    ).toEqual([])
    expect(checkRow(makeSeries({ totalEpisodes: 100, episodesWatched: 110 }))).toEqual([
      {
        reason: 'episodes-over-total',
        why: 'episodes watched exceed total episodes',
        detail: '110 watched, 100 total',
      },
    ])
    expect(checkRow(makeSeries({ seasons: 5, seasonsWatched: [1, 6, 7] }))).toEqual([
      {
        reason: 'season-over-count',
        why: 'a watched season is beyond the season count',
        detail: 'season 6 of 5',
      },
    ])
    expect(checkRow(makeSeries({ popularity: -3, voteCount: -1 }))).toEqual([
      { reason: 'negative-value', why: 'negative Popularity', detail: '-3' },
    ])
  })

  it('checkRow: a season in progress beyond the season count (when no watched one is)', () => {
    const partialSeason = { season: 9, episodes: 2, total: null }
    expect(checkRow(makeSeries({ seasons: 4, seasonsWatched: [1], partialSeason }))).toEqual([
      {
        reason: 'season-over-count',
        why: 'a watched season is beyond the season count',
        detail: 'season 9 of 4 (in progress)',
      },
    ])
    expect(checkRow(makeSeries({ seasons: 9, seasonsWatched: [1], partialSeason }))).toEqual([])
  })

  it('checkRow ignores what is unknown: total 0, seasons null', () => {
    expect(checkRow(makeSeries({ totalEpisodes: 0, episodesWatched: 12 }))).toEqual([])
    expect(checkRow(makeSeries({ seasons: null, seasonsWatched: [9] }))).toEqual([])
  })

  it('dates: a real YYYY-MM-DD is kept; blank / N/A → null quietly; anything else → null + a bad-date notice (v0.4.150)', () => {
    expect(
      parseSeriesCsv(csv(field(VALID_ROW, '2008-01-20', '2020-02-29'))).rows[0]!.firstAirDate
    ).toBe('2020-02-29')
    for (const quiet of ['', 'N/A']) {
      const { rows, warnings } = parseSeriesCsv(csv(field(VALID_ROW, '2008-01-20', quiet)))
      expect(rows[0]!.firstAirDate, quiet).toBeNull()
      expect(warnings, quiet).toEqual([])
    }
    const { rows, warnings } = parseSeriesCsv(csv(field(VALID_ROW, '2008-01-20', '2021-02-30')))
    expect(rows[0]!.firstAirDate).toBeNull()
    expect(warnings).toEqual([
      {
        record: 1,
        name: 'Breaking Bad',
        tvId: 1,
        reason: 'bad-date',
        message: 'tv_series.csv: record 1 (Breaking Bad) — unreadable First Air Date',
        detail: '2021-02-30',
      },
    ])
    // An older export's guarded cell ("'-2021") reads back unguarded, like every text cell
    const guarded = parseSeriesCsv(csv(field(VALID_ROW, '2008-01-20', "'-2021")))
    expect(guarded.warnings[0]).toMatchObject({ reason: 'bad-date', detail: '-2021' })
    // Last Episode Air Date: unreadable → null, no notice (it never had one)
    const last = parseSeriesCsv(csv(field(VALID_ROW, '2013-09-29', 'soon')))
    expect(last.rows[0]!.lastEpisodeAirDate).toBeNull()
    expect(last.warnings).toEqual([])
  })

  it('keeps the row unchanged and adds a notice that does not say "skipped"', () => {
    const { rows, warnings } = parseSeriesCsv(
      csv(
        field(VALID_ROW, ',62,2013-09-29', ',100,2013-09-29').replace(',1,62,2914', ',1,110,2914')
      )
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ episodesWatched: 110, totalEpisodes: 100 })
    expect(warnings).toEqual([
      {
        record: 1,
        name: 'Breaking Bad',
        tvId: 1,
        reason: 'episodes-over-total',
        message: 'tv_series.csv: record 1 (Breaking Bad) — episodes watched exceed total episodes',
        detail: '110 watched, 100 total',
      },
    ])
  })

  it('lists notices after every skip warning, leaving the skip warnings exactly as before', () => {
    const badDate = withId('2', field(VALID_ROW, '2008-01-20', '20/01/2008'))
    const { warnings } = parseSeriesCsv(csv(badDate, '3,Broken Row,en', VALID_ROW, withId('x')))
    const messages = warnings.map((w) => w.message)
    expect(messages[0]).toMatch(/^tv_series\.csv: skipped record 2 — /)
    expect(messages.slice(1)).toEqual([
      'tv_series.csv: skipped record 4 (Breaking Bad) — invalid TV ID',
      'tv_series.csv: record 1 (Breaking Bad) — unreadable First Air Date',
    ])
    expect(warnings.map((w) => warningLevel(w.reason))).toEqual(['skipped', 'skipped', 'notice'])
    expect(summarizeWarnings(warnings).map((r) => r.reason)).toEqual([
      'field-count',
      'invalid-id',
      'bad-date',
    ])
  })

  it('notices never make a file fail, even when every row has one', () => {
    const { rows, warnings } = parseSeriesCsv(csv(field(VALID_ROW, '2008-01-20', 'soon')))
    expect(rows).toHaveLength(1)
    expect(warnings.map((w) => w.reason)).toEqual(['bad-date'])
  })
})

describe('poster URL allow-list (v0.4.113)', () => {
  const POSTER = 'https://image.tmdb.org/t/p/w500/bb.jpg'
  const withPoster = (url: string) => field(VALID_ROW, POSTER, url)

  it('keeps a TMDB https poster, without a warning', () => {
    const { rows, warnings } = parseSeriesCsv(VALID_CSV)
    expect(rows[0]!.posterUrl).toBe(POSTER)
    expect(warnings).toEqual([])
  })

  it('a blank poster is unknown (null), without a warning', () => {
    const { rows, warnings } = parseSeriesCsv(csv(withPoster('')))
    expect(rows[0]!.posterUrl).toBeNull()
    expect(warnings).toEqual([])
  })

  it("an 'N/A' poster (older generator rows) is unknown too, without a warning", () => {
    for (const cell of ['N/A', 'n/a', ' N/A ']) {
      const { rows, warnings } = parseSeriesCsv(csv(withPoster(cell)))
      expect(rows[0]!.posterUrl, cell).toBeNull()
      expect(warnings, cell).toEqual([])
    }
  })

  it('a foreign / http / data: poster becomes null with an unsafe-poster notice that does not echo the URL', () => {
    for (const url of [
      'https://tracker.example/pixel.gif',
      'http://image.tmdb.org/t/p/w500/bb.jpg',
      '"data:image/png;base64,AAAA"',
      'javascript:alert(1)',
    ]) {
      const { rows, warnings } = parseSeriesCsv(csv(withPoster(url)))
      expect(rows, url).toHaveLength(1)
      expect(rows[0]!.posterUrl, url).toBeNull()
      expect(warnings, url).toEqual([
        {
          record: 1,
          name: 'Breaking Bad',
          tvId: 1,
          reason: 'unsafe-poster',
          message:
            'tv_series.csv: record 1 (Breaking Bad) — poster URL not allowed, placeholder shown',
        },
      ])
      expect(warningLevel(warnings[0]!.reason)).toBe('notice')
    }
  })

  it('unsafe-poster comes after the row’s other notices, and is summarized last', () => {
    const row = field(withPoster('https://tracker.example/p.gif'), '2008-01-20', 'soon')
    const { warnings } = parseSeriesCsv(csv(row))
    expect(warnings.map((w) => w.reason)).toEqual(['bad-date', 'unsafe-poster'])
    expect(summarizeWarnings(warnings).map((r) => r.reason)).toEqual(['bad-date', 'unsafe-poster'])
  })
})

// VALID_CSV with its header line rewritten by `edit` (one header string per column, in order)
const withHeaders = (edit: (headers: string[]) => string[], ...rows: string[]) => {
  const [head] = VALID_CSV.split('\n')
  return [edit(head!.split(',')).join(','), ...(rows.length ? rows : [VALID_ROW])].join('\n')
}
const rename = (from: string, to: string) => (h: string[]) => h.map((x) => (x === from ? to : x))

describe('forgiving headers', () => {
  it('ignores surrounding / repeated spaces and case', () => {
    const text = withHeaders((h) =>
      h.map((x, i) =>
        i % 3 === 0
          ? `  ${x.toUpperCase()} `
          : i % 3 === 1
            ? x.toLowerCase().replace(' ', '   ')
            : x
      )
    )
    const { rows, warnings } = parseSeriesCsv(text)
    expect(warnings).toEqual([])
    expect(rows).toEqual(parseSeriesCsv(VALID_CSV).rows)
  })

  it('accepts each alias for its column', () => {
    const cases: [
      string,
      string,
      (s: ReturnType<typeof parseSeriesCsv>['rows'][number]) => unknown,
      unknown,
    ][] = [
      ['Actors/Actresses', 'Actors', (s) => s.actors, ['Bryan Cranston']],
      ['Actors/Actresses', 'cast', (s) => s.actors, ['Bryan Cranston']],
      ['Keywords/Tags', 'Tags', (s) => s.keywords, []],
      ['Keywords/Tags', 'KEYWORDS', (s) => s.keywords, []],
      ['Total Runtime Watched (min)', 'Runtime Watched', (s) => s.totalRuntimeWatched, 2914],
      ['Total Runtime Watched (min)', 'total runtime watched', (s) => s.totalRuntimeWatched, 2914],
    ]
    for (const [from, to, pick, want] of cases) {
      const { rows } = parseSeriesCsv(withHeaders(rename(from, to)))
      expect(pick(rows[0]!), `${from} as ${to}`).toEqual(want)
    }
  })

  it('two headers for one column: the first wins, the later one is ignored', () => {
    // Actors/Actresses first, then an extra "Actors" column with other names
    const text = withHeaders((h) => [...h, 'Actors'], VALID_ROW + ',Somebody Else')
    expect(parseSeriesCsv(text).rows[0]!.actors).toEqual(['Bryan Cranston'])
  })

  // v0.4.125: the standard header beats an alias wherever it is
  it('an alias column before the standard header loses to it', () => {
    const text = withHeaders((h) => ['Cast', ...h], 'Somebody Else,' + VALID_ROW)
    const { rows, warnings } = parseSeriesCsv(text)
    expect(rows[0]!.actors).toEqual(['Bryan Cranston'])
    expect(warnings).toEqual([])
  })

  it('a padded, differently cased standard header still beats an alias before it', () => {
    const text = withHeaders(
      (h) => ['Cast', ...rename('Actors/Actresses', '  actors/ACTRESSES ')(h)],
      'Somebody Else,' + VALID_ROW
    )
    expect(parseSeriesCsv(text).rows[0]!.actors).toEqual(['Bryan Cranston'])
  })

  it('two aliases for one column: the first wins', () => {
    const text = withHeaders(
      (h) => ['Cast', ...rename('Actors/Actresses', 'Actors')(h)],
      'Somebody Else,' + VALID_ROW
    )
    expect(parseSeriesCsv(text).rows[0]!.actors).toEqual(['Somebody Else'])
  })

  it('the standard header twice: the first wins', () => {
    const text = withHeaders((h) => ['Actors/Actresses', ...h], 'Somebody Else,' + VALID_ROW)
    expect(parseSeriesCsv(text).rows[0]!.actors).toEqual(['Somebody Else'])
  })

  // v0.4.132: Papa skips empty lines before the header; the pre-scan must too (it read row 1 as [''])
  it('empty lines before the header (LF / CRLF) still resolve the header row', () => {
    const text = withHeaders((h) => ['Cast', ...h], 'Somebody Else,' + VALID_ROW)
    // Same line ending throughout: Papa takes the newline from the first line break
    const crlf = (s: string) => s.replace(/\n/g, '\r\n')
    for (const input of ['\n' + text, '\n\n' + text, crlf('\n' + text), crlf('\n\n' + text)]) {
      const lead = input.slice(0, 4)
      const { rows, warnings } = parseSeriesCsv(input)
      expect(
        rows.map((s) => s.tvId),
        JSON.stringify(lead)
      ).toEqual([1])
      expect(rows[0]!.actors).toEqual(['Bryan Cranston'])
      expect(warnings).toEqual([])
    }
    expect(parseSeriesCsv('\n' + VALID_CSV).rows.map((s) => s.tvId)).toEqual([1])
  })

  // v0.4.247: Papa took CRLF from the empty line and read the LF file as one header line
  it('empty lines before the header with other line endings than the rows: same rows as without', () => {
    const lf = csv(VALID_ROW, withId('2'))
    const crlf = lf.replace(/\n/g, '\r\n')
    for (const [lead, body] of [
      ['\r\n', lf],
      ['\r\n\n', lf],
      ['\r', lf],
      ['\n', crlf],
      ['\n\r\n', crlf],
    ] as const) {
      const got = parseSeriesCsv(lead + body)
      expect(got, JSON.stringify(lead)).toEqual(parseSeriesCsv(body))
      expect(got.rows.map((s) => s.tvId)).toEqual([1, 2])
    }
    // With a BOM in front too
    expect(parseSeriesCsv('\uFEFF\r\n' + lf)).toEqual(parseSeriesCsv(lf))
  })

  it('a quoted header with a line break in it still resolves (the pre-scan reads past the first line)', () => {
    const text = withHeaders((h) => ['"No\nte"', 'Cast', ...h], 'x,Somebody Else,' + VALID_ROW)
    expect(parseSeriesCsv(text).rows[0]!.actors).toEqual(['Bryan Cranston'])
  })

  // Replaces the old CANONICAL_HEADER map test: a name resolving to two columns would fail here
  it('every standard header beats every one of its aliases, and every alias alone fills its field', () => {
    const base = parseSeriesCsv(VALID_CSV).rows[0]
    for (const c of CSV_COLUMNS) {
      for (const alias of 'aliases' in c ? c.aliases : []) {
        const before = parseSeriesCsv(withHeaders((h) => [alias, ...h], '999,' + VALID_ROW)).rows[0]
        expect(before![c.field], `${alias} before ${c.header}`).toEqual(base![c.field])
        const alone = parseSeriesCsv(withHeaders(rename(c.header, alias))).rows[0]
        expect(alone![c.field], `${alias} for ${c.header}`).toEqual(base![c.field])
      }
    }
  })

  it('a BOM before padded headers is still stripped', () => {
    const text = '\uFEFF' + withHeaders((h) => h.map((x) => ` ${x} `))
    expect(parseSeriesCsv(text).rows[0]!.tvId).toBe(1)
  })

  it('a BOM before a padded alias header: the standard header still wins', () => {
    const text =
      '﻿' + withHeaders((h) => [' Cast ', ...h.map((x) => ` ${x} `)], 'Somebody Else,' + VALID_ROW)
    expect(parseSeriesCsv(text).rows[0]).toMatchObject({ tvId: 1, actors: ['Bryan Cranston'] })
  })

  it('a missing required column is still named by its standard header', () => {
    expect(() => parseSeriesCsv(withHeaders(rename('Genres', 'Genre List')))).toThrow(
      'CSV missing required columns: Genres'
    )
  })

  it('"ID" is not an alias: a row-number "ID" column never stands in for TV ID', () => {
    const text = withHeaders((h) => ['ID', ...h], '7,' + VALID_ROW)
    expect(parseSeriesCsv(text).rows[0]!.tvId).toBe(1)
  })
})

describe('CSV_COLUMNS', () => {
  // the generator's FIELDNAMES (tools/tvdash_gen/core.py), in order — the generator writes the file, the app reads it,
  // the export writes it back: all three must agree. Read from the .py itself (regex, no Python
  // run), so a column added there but not here fails CI.
  const FIELDNAMES = readGeneratorFieldnames()

  it('reads FIELDNAMES from tools/tvdash_gen/core.py', () => {
    expect(
      FIELDNAMES.length,
      'FIELDNAMES not found in tools/tvdash_gen/core.py — check the regex in readGeneratorFieldnames()'
    ).toBeGreaterThan(20)
  })

  it('headers match the generator FIELDNAMES and the fixture header, in order', () => {
    expect(CSV_COLUMNS.map((c) => c.header)).toEqual(FIELDNAMES)
    expect(csv().split('\n')[0]).toBe(FIELDNAMES.join(','))
  })

  it('each field appears once', () => {
    const fields = CSV_COLUMNS.map((c) => c.field)
    expect(new Set(fields).size).toBe(fields.length)
  })
})

describe('Last Watched (optional, v0.4.182)', () => {
  // VALID_ROW ends with an empty Last Watched and Partial Season; this fills Last Watched
  const withLastWatched = (value: string, row = VALID_ROW) => row.replace(/,,$/, `,${value},`)

  it('a file from before the column loads as before, with no warning', () => {
    const header = csv()
      .split('\n')[0]!
      .replace(/,Last Watched,Partial Season$/, '')
    const { rows, warnings } = parseSeriesCsv([header, VALID_ROW.replace(/,,$/, '')].join('\n'))
    expect(warnings).toEqual([])
    expect(rows[0]).toMatchObject({
      name: 'Breaking Bad',
      totalRuntimeWatched: 2914,
      lastWatched: null,
      partialSeason: null,
    })
  })

  it('empty → null, no warning; a date → the date', () => {
    const { rows, warnings } = parseSeriesCsv(
      csv(VALID_ROW, withId('2', withLastWatched('2027-02-01')))
    )
    expect(warnings).toEqual([])
    expect(rows.map((r) => r.lastWatched)).toEqual([null, '2027-02-01'])
  })

  it('an unreadable value → null and a bad-last-watched notice naming the record', () => {
    const { rows, warnings } = parseSeriesCsv(csv(withLastWatched('yesterday')))
    expect(rows[0]!.lastWatched).toBeNull()
    expect(warnings).toEqual([
      {
        record: 1,
        name: 'Breaking Bad',
        tvId: 1,
        reason: 'bad-last-watched',
        message: 'tv_series.csv: record 1 (Breaking Bad) — unreadable Last Watched',
        detail: 'yesterday',
      },
    ])
    expect(warningLevel(warnings[0]!.reason)).toBe('notice')
  })

  it('with an unreadable First Air Date too: one notice per reason', () => {
    const row = withLastWatched('yesterday').replace('2008-01-20', 'soon')
    const { warnings } = parseSeriesCsv(csv(row))
    expect(warnings.map((w) => [w.reason, w.detail])).toEqual([
      ['bad-date', 'soon'],
      ['bad-last-watched', 'yesterday'],
    ])
  })
})

describe('Partial Season (optional, v0.4.183)', () => {
  // VALID_ROW ends with an empty Partial Season (its last field)
  const withPartial = (value: string, row = VALID_ROW) => row.replace(/,$/, `,${value}`)

  it('S3:5/8 and S3:5 parse; empty is none, with no warning', () => {
    const { rows, warnings } = parseSeriesCsv(
      csv(withPartial('S3:5/8'), withId('2', withPartial('s3:5')), withId('3'))
    )
    expect(warnings).toEqual([])
    expect(rows.map((r) => r.partialSeason)).toEqual([
      { season: 3, episodes: 5, total: 8 },
      { season: 3, episodes: 5, total: null },
      null,
    ])
  })

  it.each(['S3:x', '3:5', 'S0:1', 'S3:0', 'S3:8/8', 'S3:9/8', 'S3:5/', 'S3'])(
    '%s → none, and a notice naming the record',
    (value) => {
      const { rows, warnings } = parseSeriesCsv(csv(withPartial(value)))
      expect(rows[0]!.partialSeason).toBeNull()
      expect(warnings).toEqual([
        {
          record: 1,
          name: 'Breaking Bad',
          tvId: 1,
          reason: 'bad-partial-season',
          message: 'tv_series.csv: record 1 (Breaking Bad) — unreadable Partial Season',
          detail: value,
        },
      ])
      expect(warningLevel(warnings[0]!.reason)).toBe('notice')
    }
  )

  it('formatPartialSeason writes what parsePartialSeason reads', () => {
    for (const text of ['S3:5/8', 'S12:1']) {
      expect(formatPartialSeason(parsePartialSeason(text)!)).toBe(text)
    }
    expect(parsePartialSeason('S3:5/0')).toEqual({ season: 3, episodes: 5, total: null })
  })
})

describe('BOM and guarded cells', () => {
  it('a UTF-8 BOM before the header parses like no BOM', () => {
    const { rows, warnings } = parseSeriesCsv('\uFEFF' + VALID_CSV)
    expect(warnings).toEqual([])
    expect(rows[0]).toMatchObject({ tvId: 1, name: 'Breaking Bad' })
  })

  it('unguardCell drops the apostrophe only before a formula character', () => {
    expect(unguardCell("'=x")).toBe('=x')
    expect(unguardCell("'+1")).toBe('+1')
    expect(unguardCell("'-1")).toBe('-1')
    expect(unguardCell("'@a")).toBe('@a')
    expect(unguardCell("'\tx")).toBe('\tx')
    expect(unguardCell("'hello")).toBe("'hello")
    expect(unguardCell("'")).toBe("'")
    expect(unguardCell('=x')).toBe('=x')
    expect(unguardCell(undefined)).toBeUndefined()
  })

  it("text cells read back unguarded: '=x name → =x, 'hello unchanged, lists too", () => {
    const row = VALID_ROW.replace('Breaking Bad', "'=x").replace('"Drama,Crime"', `"'@Drama,Crime"`)
    const { rows } = parseSeriesCsv(
      csv(row, withId('2', VALID_ROW.replace('Breaking Bad', "'hello")))
    )
    expect(rows[0]!.name).toBe('=x')
    expect(rows[0]!.genres).toEqual(['@Drama', 'Crime'])
    expect(rows[1]!.name).toBe("'hello")
  })
})

// One driver (v0.4.94): parseSeriesCsv is Papa's step mode. These pin the outputs the former one-shot
// driver had on the old parity cases — rows, warnings (order included) and fatal messages.
describe('pinned outputs (former parity cases)', () => {
  const ids = (text: string) => parseSeriesCsv(text).rows.map((s) => s.tvId)
  const warned = (text: string) => parseSeriesCsv(text).warnings.map((w) => [w.record, w.reason])
  const header = VALID_CSV.split('\n')[0]

  it('one valid row', () => {
    expect(ids(VALID_CSV)).toEqual([1])
    expect(warned(VALID_CSV)).toEqual([])
  })

  it('field-count, invalid and duplicate rows mixed: field-count warnings first, then row warnings', () => {
    const text = csv(VALID_ROW, '2,Too short', withId('x'), VALID_ROW, withId('4'), '5,also,short')
    expect(ids(text)).toEqual([1, 4])
    expect(warned(text)).toEqual([
      [2, 'field-count'],
      [6, 'field-count'],
      [3, 'invalid-id'],
      [4, 'duplicate-id'],
    ])
  })

  it('quoted newlines and quotes', () => {
    const quoted = withId(
      '3',
      VALID_ROW.replace('A chemistry teacher', '"A chemistry\nteacher, with ""quotes"""')
    )
    const { rows, warnings } = parseSeriesCsv(csv(VALID_ROW, quoted))
    expect(rows.map((s) => s.tvId)).toEqual([1, 3])
    expect(rows[1]!.overview).toBe('A chemistry\nteacher, with "quotes"')
    expect(warnings).toEqual([])
  })

  it('a BOM; blank lines', () => {
    expect(ids('\uFEFF' + csv(VALID_ROW, withId('2')))).toEqual([1, 2])
    expect(ids(csv(VALID_ROW, '', withId('2'), ''))).toEqual([1, 2])
  })

  it('a broken quote is fatal (the quote error, not a later check)', () => {
    const text = csv(
      VALID_ROW,
      withId('2', VALID_ROW.replace('Bryan Cranston', '"Bryan Cranston')),
      withId('3')
    )
    expect(() => parseSeriesCsv(text)).toThrow(/^CSV parse error: /)
  })

  it('an empty file / a header only → no rows, no warnings', () => {
    expect(parseSeriesCsv('')).toEqual({ rows: [], warnings: [] })
    expect(parseSeriesCsv(header!)).toEqual({ rows: [], warnings: [] })
  })

  it('every row skipped → the "no valid rows" error naming the first warning', () => {
    expect(() => parseSeriesCsv(csv(withId('x'), withId('0')))).toThrow(
      'CSV has no valid rows — all 2 skipped. First: tv_series.csv: skipped record 1 (Breaking Bad) — invalid TV ID'
    )
  })

  it('missing required columns', () => {
    expect(() => parseSeriesCsv('ID,Title\n1,A')).toThrow(/^CSV missing required columns: /)
  })

  it('many rows', () => {
    expect(ids(csv(...Array.from({ length: 300 }, (_, i) => withId(String(i + 1)))))).toEqual(
      Array.from({ length: 300 }, (_, i) => i + 1)
    )
  })

  it('reports progress from 0 to 1, never decreasing', () => {
    const seen: number[] = []
    parseSeriesCsv(csv(...Array.from({ length: 50 }, (_, i) => withId(String(i + 1)))), (f) =>
      seen.push(f)
    )
    expect(seen.length).toBeGreaterThan(10)
    expect(seen[seen.length - 1]).toBe(1)
    expect(seen.every((f, i) => f >= 0 && f <= 1 && (i === 0 || f >= seen[i - 1]!))).toBe(true)
  })
})

describe('partial rows (progressive first paint, v0.4.208)', () => {
  it('hands over the first PARTIAL_ROWS kept rows once; the result is unchanged', () => {
    const text = rowsCsv(PARTIAL_ROWS * 2 + 7)
    const batches: number[] = []
    const ids: number[] = []
    const result = parseSeriesCsv(text, undefined, (rows) => {
      batches.push(rows.length)
      ids.push(...rows.map((r) => r.tvId))
    })
    expect(batches).toEqual([PARTIAL_ROWS])
    expect(ids).toEqual(result.rows.slice(0, PARTIAL_ROWS).map((r) => r.tvId))
    expect(result).toEqual(parseSeriesCsv(text))
  })

  it('a header without a required column hands over nothing (the parse fails)', () => {
    const text = rowsCsv(PARTIAL_ROWS + 1).replace(/^TV ID,/, 'Id,')
    const onPartial = vi.fn()
    expect(() => parseSeriesCsv(text, undefined, onPartial)).toThrow(/missing required columns/)
    expect(onPartial).not.toHaveBeenCalled()
  })
})
