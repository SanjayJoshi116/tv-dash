import { useMemo, useState } from 'react'
import { Alert, Button } from 'antd'
import { SECTION_GAP } from '../constants/layout'
import { readSetting, writeSetting } from '../utils/settingsSchema'
import { hashWarnings } from '../utils/hash'
import { countLabel, formatCount } from '../utils/format'
import { capNotices } from '../utils/warningList'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import {
  summarizeWarnings,
  warningLevel,
  type CsvWarning,
  type WarningReason,
} from '../utils/parseSeriesCsv'

const MAX_LISTED = 3

const REASON_LABELS: Record<WarningReason, [one: string, many: string]> = {
  'field-count': ['wrong field count', 'wrong field counts'],
  'invalid-id': ['invalid TV ID', 'invalid TV IDs'],
  'duplicate-id': ['duplicate TV ID', 'duplicate TV IDs'],
  'episodes-over-total': ['episodes watched over total', 'episodes watched over total'],
  'season-over-count': [
    'watched season beyond the season count',
    'watched seasons beyond the season count',
  ],
  'negative-value': ['negative value', 'negative values'],
  'bad-date': ['unreadable first air date', 'unreadable first air dates'],
  'bad-last-watched': ['unreadable last-watched date', 'unreadable last-watched dates'],
  'bad-partial-season': ['unreadable season in progress', 'unreadable seasons in progress'],
  'unsafe-poster': ['poster URL not allowed', 'poster URLs not allowed'],
}

const rows = (n: number) => countLabel(n, ['row', 'rows'])

// "2 rows in tv_series.csv skipped · 3 rows look inconsistent" — only the parts that occur. The
// skipped-only wording is unchanged from before notices existed.
function bannerTitle(skipped: number, notices: number): string {
  const parts: string[] = []
  if (skipped > 0) parts.push(`${rows(skipped)} in tv_series.csv skipped`)
  if (notices > 0)
    parts.push(
      `${rows(notices)}${skipped > 0 ? '' : ' in tv_series.csv'} ${notices === 1 ? 'looks' : 'look'} inconsistent`
    )
  return parts.join(' · ')
}

// "1 wrong field count · 2 duplicate TV IDs"
function warningSummary(warnings: readonly CsvWarning[]): string {
  return summarizeWarnings(warnings)
    .map(({ reason, count }) => countLabel(count, REASON_LABELS[reason]))
    .join(' · ')
}

// "+ 1,234 more unreadable first air dates" — the notices of one reason past the cap
const moreLine = (reason: WarningReason, count: number) => {
  const [one, many] = REASON_LABELS[reason]
  return `+ ${countLabel(count, [`more ${one}`, `more ${many}`])}`
}

interface Props {
  warnings: CsvWarning[]
}

// Skipped CSV rows used to be console-only, so shows could silently vanish (e.g. series-search.py
// appending rows with a different column count). Collapsed: the first three + "Show all N";
// expanded: every warning in a capped scroll box. Copy puts them all on the clipboard. Notices are
// capped per reason (v0.4.124, capNotices): the first 50, then one "+ N more …" line — listed and copied.
// Dismissal is saved as the warning set's hash (`dismissedWarnings`): the same set stays hidden
// across reloads, a different set (new / removed / changed warning) shows the banner again, and
// resetSettings() clears it. Kept-but-inconsistent rows (notices, v0.4.105) are listed the same
// way; a notice-only banner is `info`, not `warning` — no data was lost.
export function CsvWarningBanner({ warnings }: Props) {
  // The message text is what's listed, copied and hashed — unchanged since warnings were structured,
  // so a set dismissed before still matches
  const messages = useMemo(() => warnings.map((w) => w.message), [warnings])
  const hash = useMemo(() => hashWarnings(messages), [messages])
  // Rows, not warnings: one kept row can carry several notices
  const [skipped, notices] = useMemo(() => {
    const records = { skipped: new Set<number>(), notice: new Set<number>() }
    for (const w of warnings) records[warningLevel(w.reason)].add(w.record)
    return [records.skipped.size, records.notice.size]
  }, [warnings])
  // What's listed and copied: the message plus a notice's values (not hashed); notices capped per reason
  const lines = useMemo(() => {
    const { shown, more } = capNotices(warnings)
    return [
      ...shown.map((w) => (w.detail ? `${w.message} (${w.detail})` : w.message)),
      ...more.map(({ reason, count }) => moreLine(reason, count)),
    ]
  }, [warnings])
  // Computed once per warning list, not on every AppLayout render
  const title = useMemo(() => bannerTitle(skipped, notices), [skipped, notices])
  const summary = useMemo(() => warningSummary(warnings), [warnings])
  // Read once per mount (AppLayout lives for the whole visit); the click updates it at once
  const [dismissed, setDismissed] = useState(() => readSetting('dismissedWarnings'))
  const [expanded, setExpanded] = useState(false)
  const { copy, holder } = useCopyToClipboard()
  if (warnings.length === 0 || dismissed === hash) return null

  const dismiss = () => {
    setDismissed(hash)
    writeSetting('dismissedWarnings', hash)
  }

  const listed = expanded ? lines : lines.slice(0, MAX_LISTED)
  const hidden = lines.length - listed.length
  return (
    <>
      {holder}
      <Alert
        id="csv-warnings"
        type={skipped > 0 ? 'warning' : 'info'}
        showIcon
        closable
        onClose={dismiss}
        style={{ marginBottom: SECTION_GAP }}
        message={title}
        action={
          <Button size="small" onClick={() => copy(lines.join('\n'))}>
            Copy
          </Button>
        }
        description={
          <>
            <div id="csv-warnings-summary" style={{ marginBottom: 4 }}>
              {summary}
            </div>
            <div role="list" style={expanded ? { maxHeight: 200, overflowY: 'auto' } : undefined}>
              {listed.map((w, i) => (
                <div role="listitem" key={i}>
                  {w}
                </div>
              ))}
            </div>
            {hidden > 0 && (
              <Button
                type="link"
                size="small"
                style={{ padding: 0 }}
                onClick={() => setExpanded(true)}
              >
                Show all {formatCount(warnings.length)}
              </Button>
            )}
          </>
        }
      />
    </>
  )
}
