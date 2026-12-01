import { useMemo, useState } from 'react'
import { Alert, Button } from 'antd'
import { SECTION_GAP } from '../constants/ui'
import { getSettings, parseDismissedWarnings, saveSetting } from '../utils/settings'
import { hashWarnings } from '../utils/hash'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'

const MAX_LISTED = 3

interface Props {
  warnings: string[]
}

// Skipped CSV rows used to be console-only, so shows could silently vanish (e.g. series-search.py
// appending rows with a different column count). Collapsed: the first three + "Show all N";
// expanded: every warning in a capped scroll box. Copy puts them all on the clipboard.
// Dismissal is saved as the warning set's hash (`dismissedWarnings`): the same set stays hidden
// across reloads, a different set (new / removed / changed warning) shows the banner again, and
// resetSettings() clears it.
export function CsvWarningBanner({ warnings }: Props) {
  const hash = useMemo(() => hashWarnings(warnings), [warnings])
  // Read once per mount (AppLayout lives for the whole visit); the click updates it at once
  const [dismissed, setDismissed] = useState(() => parseDismissedWarnings(getSettings().dismissedWarnings))
  const [expanded, setExpanded] = useState(false)
  const { copy, holder } = useCopyToClipboard()
  if (warnings.length === 0 || dismissed === hash) return null

  const dismiss = () => {
    setDismissed(hash)
    saveSetting('dismissedWarnings', hash)
  }

  const listed = expanded ? warnings : warnings.slice(0, MAX_LISTED)
  const hidden = warnings.length - listed.length
  return (
    <>
      {holder}
      <Alert
        id="csv-warnings"
        type="warning"
        showIcon
        closable
        onClose={dismiss}
        style={{ marginBottom: SECTION_GAP }}
        message={`${warnings.length} ${warnings.length === 1 ? 'row' : 'rows'} in tv_series.csv skipped`}
        action={<Button size="small" onClick={() => copy(warnings.join('\n'))}>Copy</Button>}
        description={
          <>
            <div role="list" style={expanded ? { maxHeight: 200, overflowY: 'auto' } : undefined}>
              {listed.map((w, i) => <div role="listitem" key={i}>{w}</div>)}
            </div>
            {hidden > 0 && (
              <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setExpanded(true)}>
                Show all {warnings.length}
              </Button>
            )}
          </>
        }
      />
    </>
  )
}
