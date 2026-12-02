import { describe, it, expect } from 'vitest'
import { CSV_COLUMNS, parseSeriesCsv, summarizeWarnings, unguardCell } from './parseSeriesCsv'
import { VALID_CSV, VALID_ROW, csv, withId } from './parseSeriesCsv.fixture'

describe('parseSeriesCsv', () => {
  it('maps a valid row', () => {
    const { rows, warnings } = parseSeriesCsv(VALID_CSV)
    expect(warnings).toEqual([])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      tvId: 1, name: 'Breaking Bad', voteAverage: 9.5, episodeRuntime: 47,
      genres: ['Drama', 'Crime'], seasonsWatched: [1], totalRuntimeWatched: 2914,
    })
  })

  it('dedupes list fields (a name listed twice counts once in charts)', () => {
    const { rows } = parseSeriesCsv(csv(VALID_ROW.replace('"Drama,Crime"', '"Drama, Crime,Drama ,"')))
    expect(rows[0].genres).toEqual(['Drama', 'Crime'])
  })

  it('throws when required columns are missing', () => {
    expect(() => parseSeriesCsv('ID,Title\n1,Show A')).toThrow('CSV missing required columns')
  })

  it('skips a malformed row with a warning instead of failing the whole file', () => {
    const { rows, warnings } = parseSeriesCsv(csv(VALID_ROW, '2,Broken Row,en'))
    expect(rows.map(s => s.name)).toEqual(['Breaking Bad'])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toMatchObject({ record: 2, name: null, tvId: null, reason: 'field-count' })
    // Same text as before warnings were structured (saved dismissals hash it)
    expect(warnings[0].message).toMatch(/^tv_series\.csv: skipped record 2 — /)
  })

  it('treats a broken quote as fatal instead of silently swallowing later rows', () => {
    expect(() => parseSeriesCsv(csv(VALID_ROW.replace('"Drama,Crime"', '"Drama,Crime'), withId('2'))))
      .toThrow('CSV parse error')
  })

  it('skips rows with a blank or invalid TV ID', () => {
    const { rows, warnings } = parseSeriesCsv(csv(VALID_ROW, withId(''), withId('abc')))
    expect(rows.map(s => s.tvId)).toEqual([1])
    expect(warnings).toHaveLength(2)
    expect(warnings[0]).toMatchObject({ record: 2, name: 'Breaking Bad', tvId: null, reason: 'invalid-id' })
    expect(warnings[0].message).toBe('tv_series.csv: skipped record 2 (Breaking Bad) — invalid TV ID')
  })

  it('numbers records by data row, not file line, when an earlier field spans lines', () => {
    const multiline = VALID_ROW.replace('A chemistry teacher', '"A chemistry\nteacher"')
    const { rows, warnings } = parseSeriesCsv(csv(multiline, '2,Broken Row,en'))
    expect(rows[0].overview).toBe('A chemistry\nteacher')
    expect(warnings[0].record).toBe(2)
  })

  it('skips duplicate TV IDs, keeping the first', () => {
    const { rows, warnings } = parseSeriesCsv(csv(VALID_ROW, VALID_ROW.replace('Breaking Bad', 'Dupe')))
    expect(rows.map(s => s.name)).toEqual(['Breaking Bad'])
    expect(warnings).toEqual([{
      record: 2, name: 'Dupe', tvId: 1, reason: 'duplicate-id',
      message: 'tv_series.csv: skipped record 2 (Dupe) — duplicate TV ID 1',
    }])
  })

  it('names a row without a Name "unnamed" in the message', () => {
    const { warnings } = parseSeriesCsv(csv(VALID_ROW, withId('x').replace('Breaking Bad', '')))
    expect(warnings[0].name).toBeNull()
    expect(warnings[0].message).toBe('tv_series.csv: skipped record 2 (unnamed) — invalid TV ID')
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
    expect(() => parseSeriesCsv(csv('2,Broken Row,en', '3,Also Broken,en'))).toThrow('CSV has no valid rows — all 2 skipped')
  })

  it('returns no rows (not an error) for an empty or header-only file', () => {
    expect(parseSeriesCsv('')).toEqual({ rows: [], warnings: [] })
    expect(parseSeriesCsv(csv())).toEqual({ rows: [], warnings: [] })
  })

  it('maps blank / 0 year, rating and seasons to null', () => {
    // VALID_ROW: seasons=5 (field 4), year=2008 (field 6), vote average=9.5 (field 15)
    const fields = VALID_ROW.replace('"Drama,Crime"', 'Drama').split(',')
    fields[3] = ''; fields[5] = '0'; fields[14] = '0'
    const [s] = parseSeriesCsv(csv(fields.join(','))).rows
    expect([s.seasons, s.firstAirYear, s.voteAverage]).toEqual([null, null, null])
  })

  it('maps a fractional or absurd season count to null', () => {
    const { rows } = parseSeriesCsv(csv(
      VALID_ROW.replace(',en,5,', ',en,2.5,'),
      withId('2', VALID_ROW.replace(',en,5,', ',en,1e7,')),
      withId('3', VALID_ROW.replace(',en,5,', ',en,1000,')),
    ))
    expect(rows.map(r => r.seasons)).toEqual([null, null, 1000])
  })

  it('maps a zero or negative episode runtime to null', () => {
    const { rows } = parseSeriesCsv(csv(VALID_ROW.replace(',47,', ',0,'), withId('2', VALID_ROW.replace(',47,', ',-5,'))))
    expect(rows.map(r => r.episodeRuntime)).toEqual([null, null])
  })

  it('maps blank or N/A language / age rating to null', () => {
    const fields = VALID_ROW.replace('"Drama,Crime"', 'Drama').split(',')
    fields[2] = 'N/A'; fields[21] = ''
    const [s] = parseSeriesCsv(csv(fields.join(','))).rows
    expect([s.language, s.ageRating]).toEqual([null, null])
  })

  it('dedupes seasons watched and keeps only positive integers', () => {
    const [s] = parseSeriesCsv(csv(VALID_ROW.replace(',TV-MA,1,', ',TV-MA,"2,1,2,0,-1,1.5",'))).rows
    expect(s.seasonsWatched).toEqual([2, 1])
  })

  it('maps N/A or garbage runtime to null and keeps fractional numbers', () => {
    const row = (runtime: string, watched: string) => VALID_ROW.replace(',47,', `,${runtime},`).replace(/,2914$/, `,${watched}`)
    const { rows } = parseSeriesCsv(csv(row('N/A', '125.5'), withId('2', row('abc', 'x'))))
    expect(rows[0].episodeRuntime).toBeNull()
    expect(rows[0].totalRuntimeWatched).toBe(125.5)
    expect(rows[1].episodeRuntime).toBeNull()
    expect(rows[1].totalRuntimeWatched).toBe(0)
  })
})

describe('CSV_COLUMNS', () => {
  // series-search.py's FIELDNAMES, in order — the generator writes the file, the app reads it,
  // the export writes it back: all three must agree
  const FIELDNAMES = [
    'TV ID', 'Name', 'Language', 'Seasons', 'Episode Runtime', 'First Air Year',
    'Genres', 'Creators', 'Networks', 'Status', 'Total Episodes', 'Last Episode Air Date',
    'Popularity', 'Vote Count', 'Vote Average', 'Actors/Actresses', 'Keywords/Tags',
    'First Air Date', 'Overview', 'Tagline', 'Poster URL', 'Age Rating',
    'Seasons Watched', 'Episodes Watched', 'Total Runtime Watched (min)',
  ]

  it('headers match the generator FIELDNAMES and the fixture header, in order', () => {
    expect(CSV_COLUMNS.map(c => c.header)).toEqual(FIELDNAMES)
    expect(csv().split('\n')[0]).toBe(FIELDNAMES.join(','))
  })

  it('each field appears once', () => {
    const fields = CSV_COLUMNS.map(c => c.field)
    expect(new Set(fields).size).toBe(fields.length)
  })
})

describe('BOM and guarded cells', () => {
  it('a UTF-8 BOM before the header parses like no BOM', () => {
    const { rows, warnings } = parseSeriesCsv('\uFEFF' + VALID_CSV)
    expect(warnings).toEqual([])
    expect(rows[0]).toMatchObject({ tvId: 1, name: 'Breaking Bad' })
  })

  it("unguardCell drops the apostrophe only before a formula character", () => {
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
    const { rows } = parseSeriesCsv(csv(row, withId('2', VALID_ROW.replace('Breaking Bad', "'hello"))))
    expect(rows[0].name).toBe('=x')
    expect(rows[0].genres).toEqual(['@Drama', 'Crime'])
    expect(rows[1].name).toBe("'hello")
  })
})

// One driver (v0.4.94): parseSeriesCsv is Papa's step mode. These pin the outputs the former one-shot
// driver had on the old parity cases — rows, warnings (order included) and fatal messages.
describe('pinned outputs (former parity cases)', () => {
  const ids = (text: string) => parseSeriesCsv(text).rows.map(s => s.tvId)
  const warned = (text: string) => parseSeriesCsv(text).warnings.map(w => [w.record, w.reason])
  const header = VALID_CSV.split('\n')[0]

  it('one valid row', () => {
    expect(ids(VALID_CSV)).toEqual([1])
    expect(warned(VALID_CSV)).toEqual([])
  })

  it('field-count, invalid and duplicate rows mixed: field-count warnings first, then row warnings', () => {
    const text = csv(VALID_ROW, '2,Too short', withId('x'), VALID_ROW, withId('4'), '5,also,short')
    expect(ids(text)).toEqual([1, 4])
    expect(warned(text)).toEqual([[2, 'field-count'], [6, 'field-count'], [3, 'invalid-id'], [4, 'duplicate-id']])
  })

  it('quoted newlines and quotes', () => {
    const quoted = withId('3', VALID_ROW.replace('A chemistry teacher', '"A chemistry\nteacher, with ""quotes"""'))
    const { rows, warnings } = parseSeriesCsv(csv(VALID_ROW, quoted))
    expect(rows.map(s => s.tvId)).toEqual([1, 3])
    expect(rows[1].overview).toBe('A chemistry\nteacher, with "quotes"')
    expect(warnings).toEqual([])
  })

  it('a BOM; blank lines', () => {
    expect(ids('\uFEFF' + csv(VALID_ROW, withId('2')))).toEqual([1, 2])
    expect(ids(csv(VALID_ROW, '', withId('2'), ''))).toEqual([1, 2])
  })

  it('a broken quote is fatal (the quote error, not a later check)', () => {
    const text = csv(VALID_ROW, withId('2', VALID_ROW.replace('Bryan Cranston', '"Bryan Cranston')), withId('3'))
    expect(() => parseSeriesCsv(text)).toThrow(/^CSV parse error: /)
  })

  it('an empty file / a header only → no rows, no warnings', () => {
    expect(parseSeriesCsv('')).toEqual({ rows: [], warnings: [] })
    expect(parseSeriesCsv(header)).toEqual({ rows: [], warnings: [] })
  })

  it('every row skipped → the "no valid rows" error naming the first warning', () => {
    expect(() => parseSeriesCsv(csv(withId('x'), withId('0'))))
      .toThrow('CSV has no valid rows — all 2 skipped. First: tv_series.csv: skipped record 1 (Breaking Bad) — invalid TV ID')
  })

  it('missing required columns', () => {
    expect(() => parseSeriesCsv('ID,Title\n1,A')).toThrow(/^CSV missing required columns: /)
  })

  it('many rows', () => {
    expect(ids(csv(...Array.from({ length: 300 }, (_, i) => withId(String(i + 1)))))).toEqual(Array.from({ length: 300 }, (_, i) => i + 1))
  })

  it('reports progress from 0 to 1, never decreasing', () => {
    const seen: number[] = []
    parseSeriesCsv(csv(...Array.from({ length: 50 }, (_, i) => withId(String(i + 1)))), f => seen.push(f))
    expect(seen.length).toBeGreaterThan(10)
    expect(seen[seen.length - 1]).toBe(1)
    expect(seen.every((f, i) => f >= 0 && f <= 1 && (i === 0 || f >= seen[i - 1]))).toBe(true)
  })
})
