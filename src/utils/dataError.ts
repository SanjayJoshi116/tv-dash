import { CSV_FILE } from '../constants/csvFile'
import { lookup } from './lookup'

// Why the data couldn't be loaded — classified by stage in the CSV resource (utils/csvResource.ts), not by message text
export type TvDataError =
  | { kind: 'http'; status: number; message: string; webPage?: true }
  | { kind: 'timeout' | 'network' | 'parse'; message: string }

// The CSV request answered with a non-2xx status — or with a web page instead of the CSV (SPA hosts
// rewrite a missing file to index.html with 200), which counts as "not found" (`webPage`)
export class HttpError extends Error {
  readonly status: number
  readonly webPage: boolean
  constructor(status: number, statusText: string, webPage = false) {
    super(httpStatusLine(status, statusText))
    this.status = status
    this.webPage = webPage
    this.name = 'HttpError'
  }
}

// The "not found" error for a web page received instead of the CSV
export const webPageError = () =>
  new HttpError(404, 'Not Found (the server answered with a web page)', true)

// A body that is an HTML page, not CSV — decided by content, not Content-Type (some hosts label CSV
// text/html). A CSV starts with its header row, so it can never start with `<!doctype html` / `<html`.
export function looksLikeHtml(text: string): boolean {
  const head = text
    .slice(0, 512)
    .replace(/^\uFEFF/, '')
    .trimStart()
    .slice(0, 14)
    .toLowerCase()
  return head.startsWith('<!doctype html') || head.startsWith('<html')
}

// HTTP/2 responses carry no status text — fall back to the standard reason phrase, never a dangling colon
const STATUS_TEXT: Record<string, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  408: 'Request Timeout',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
}

export function httpStatusLine(status: number, statusText = ''): string {
  const text = statusText.trim() || (lookup(STATUS_TEXT, String(status)) ?? '')
  return text ? `HTTP ${status} ${text}` : `HTTP ${status}`
}

export const FETCH_TIMEOUT_MS = 10_000

// The error screen's title + description for each cause (the offline case is DataGate's own)
// `action`: what else the error screen offers besides Retry — 'open-file' (a CSV from disk) when
// the site has no data file
export interface DataErrorCopy {
  title: string
  description: string
  action?: 'open-file'
}

export function describeDataError(e: TvDataError): DataErrorCopy {
  switch (e.kind) {
    case 'http':
      return e.status === 404
        ? {
            title: 'Data file not found',
            description: `${e.webPage ? `The server answered with a web page instead of ${CSV_FILE}.` : `There is no ${CSV_FILE} on the server.`} Add it to the public/ folder or create it with tools/series-search.py.`,
            action: 'open-file',
          }
        : { title: 'Server error', description: `The server answered ${e.message}.` }
    case 'timeout':
      return {
        title: "The server didn't respond",
        description: `No answer within ${FETCH_TIMEOUT_MS / 1000} seconds. Check your connection and retry.`,
      }
    case 'network':
      return { title: "Couldn't reach the server", description: e.message }
    case 'parse':
      return { title: "The data file couldn't be read", description: e.message }
  }
}

// "Cause: http 500" — appended to Copy details
export function errorCause(e: TvDataError): string {
  return e.kind === 'http' ? `Cause: http ${e.status}` : `Cause: ${e.kind}`
}
