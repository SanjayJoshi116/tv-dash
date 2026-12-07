// A demo row by column name (v0.4.222), written by Papa.unparse like the app's export
// (utils/exportData.ts): quoted only when needed. Its own module so demoCsv.ts and demoLibrary.ts
// share it without importing each other.
import Papa from 'papaparse'
import { CSV_COLUMNS } from '../utils/parseSeriesCsv'

// Keyed by CSV header from the one column table (a typo'd header fails to compile); an unset
// column is an empty cell, so a new optional column needs no edit here
export type CsvRecord = Partial<Record<(typeof CSV_COLUMNS)[number]['header'], string | number>>

// One CSV row in CSV_COLUMNS order
export const toCsvRow = (record: CsvRecord): string =>
  Papa.unparse([CSV_COLUMNS.map((c) => record[c.header] ?? '')], { newline: '\n' })

// The header row from the one column table, then the rows
export const csvOf = (rows: readonly string[]): string =>
  [CSV_COLUMNS.map((c) => c.header).join(','), ...rows].join('\n')
