import { Fragment, memo, useState } from 'react'
import { Alert } from 'antd'
import type { TvData } from '../types/series'
import type { LoadChange } from '../utils/reuseRows'
import { SECTION_GAP } from '../constants/layout'
import { getTvIndex } from '../utils/tvIndex'
import { showName } from '../utils/derive'
import { countLabel, describeChange } from '../utils/format'
import { ShowLink } from './ShowLink'

// Shows named in the notice; the rest are counted
export const SINCE_VISIT_NAMED = 5

interface Props {
  // What the server's data changed against the saved copy shown at start
  change: LoadChange
  data: TvData
}

// Shell-level: the dashboard started from the saved copy and the server's data then brought new or
// changed shows. Names the first few (each opens the show); removed shows are only counted.
// Dismissed for the visit (until another source clears the news). Memoized: its props are stable
// while the shell re-renders for other meta changes (a refresh's spinner…)
export const NewSinceVisitNotice = memo(function NewSinceVisitNotice({ change, data }: Props) {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null
  const { byId } = getTvIndex(data)
  const added = new Set(change.added)
  const shows = [...change.added, ...change.updated].flatMap((id) => {
    const s = byId.get(id)
    return s ? [s] : []
  })
  const named = shows.slice(0, SINCE_VISIT_NAMED)
  const more = shows.length - named.length
  return (
    <Alert
      id="since-visit-notice"
      type="success"
      showIcon
      role="status"
      closable
      onClose={() => setDismissed(true)}
      style={{ marginBottom: SECTION_GAP }}
      message={`New since your last visit: ${describeChange(change)}`}
      description={
        named.length > 0 && (
          <span>
            {named.map((s, i) => (
              <Fragment key={s.tvId}>
                {i > 0 && ', '}
                {/* Its own name ("…: new since …"), so it never reads as a show card */}
                <ShowLink
                  tvId={s.tvId}
                  ariaLabel={`${showName(s)}: ${added.has(s.tvId) ? 'new' : 'updated'} since your last visit`}
                >
                  {showName(s)}
                </ShowLink>
              </Fragment>
            ))}
            {more > 0 && ` and ${countLabel(more, ['other', 'others'])}`}
          </span>
        )
      }
    />
  )
})
