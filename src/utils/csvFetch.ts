import { HttpError, looksLikeHtml, webPageError } from './dataError'

// The server's cache validators for a text — sent back by a background refresh so an unchanged file
// is a 304 (no download, no parse)
export interface Validators {
  etag: string | null
  lastModified: string | null
}
export const NO_VALIDATORS: Validators = { etag: null, lastModified: null }

export type CsvResponse =
  { kind: 'not-modified' } | { kind: 'text'; text: string; validators: Validators }

// One request for a CSV: its text + validators, or "not modified" for a conditional request.
// Throws HttpError for a non-2xx answer, and a 404 one for a web page (SPA hosts — and Vite's dev /
// preview servers — answer a missing file with index.html + 200).
export async function fetchText(
  url: string,
  signal: AbortSignal,
  init?: RequestInit
): Promise<CsvResponse> {
  const r = await fetch(url, { ...init, signal })
  if (r.status === 304) return { kind: 'not-modified' }
  if (!r.ok) throw new HttpError(r.status, r.statusText)
  const validators = {
    etag: r.headers?.get('ETag') ?? null,
    lastModified: r.headers?.get('Last-Modified') ?? null,
  }
  const text = await r.text()
  if (looksLikeHtml(text)) throw webPageError()
  return { kind: 'text', text, validators }
}

// Conditional-request headers for the validators we have (none → a plain request)
export function conditionalHeaders(v: Validators | null): Record<string, string> {
  const h: Record<string, string> = {}
  if (v?.etag) h['If-None-Match'] = v.etag
  if (v?.lastModified) h['If-Modified-Since'] = v.lastModified
  return h
}
