// A CSV to parse: a string (the site's CSV), or a Blob — a File the user opened — read only where it's
// parsed (in the worker for a big file, so the main thread never holds its text). Pure: the worker
// imports it too.
export type CsvInput = string | Blob

// Characters of a string, bytes of a Blob (≈ the same for this data)
export const csvSize = (input: CsvInput): number =>
  typeof input === 'string' ? input.length : input.size

export const csvText = async (input: CsvInput): Promise<string> =>
  typeof input === 'string' ? input : input.text()
