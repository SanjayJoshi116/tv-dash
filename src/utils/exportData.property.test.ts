// Property-based tests (fast-check, v0.4.126): the export's promise — re-importing an exported file
// gives back the same library. Same seeding as parseSeriesCsv.property.test.ts (FC_SEED / FC_RUNS
// override for a local hunt: `FC_RUNS=2000 npx vitest run exportData.property`). The generated rows
// are parser-reachable only (exportData.fixture.ts), so the check is exact equality. A counterexample
// becomes an example test in exportData.test.ts next to the fix.
import { env } from 'node:process'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { toSeriesCsv } from './exportData'
import { arbLibrary, arbPersonal } from './exportData.fixture'
import { parseSeriesCsv } from './parseSeriesCsv'

fc.configureGlobal({ seed: Number(env.FC_SEED ?? 20261202), numRuns: Number(env.FC_RUNS ?? 200) })

describe('toSeriesCsv properties', () => {
  it('round trip: parsing the export gives the same rows, in order, with no warnings', () => {
    fc.assert(
      fc.property(arbLibrary, (rows) => {
        const { rows: back, warnings } = parseSeriesCsv(toSeriesCsv(rows))
        expect(warnings).toEqual([])
        expect(back).toEqual(rows)
      })
    )
  })

  it('round trip with personal columns: the extra columns are ignored on re-import', () => {
    const libraryAndPersonal = arbLibrary.chain((rows) =>
      arbPersonal(rows).map((personal) => [rows, personal] as const)
    )
    fc.assert(
      fc.property(libraryAndPersonal, ([rows, personal]) => {
        const { rows: back, warnings } = parseSeriesCsv(toSeriesCsv(rows, personal))
        expect(warnings).toEqual([])
        expect(back).toEqual(rows)
      })
    )
  })
})
