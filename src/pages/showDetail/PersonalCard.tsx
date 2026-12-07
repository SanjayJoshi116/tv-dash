import { useRef, type ComponentRef, type CSSProperties } from 'react'
import { Button, Card, Input, Rate, Space, Switch, Typography, message } from 'antd'
import { HeartFilled, HeartOutlined } from '@ant-design/icons'
import type { TvSeries } from '../../types/series'
import type { Theme } from '../../types/theme'
import { PERSONAL_NOTES_MAX, type PersonalEntry, type PersonalPatch } from '../../types/personal'
import { formatRating } from '../../utils/format'
import type { ShowDetailShortcutKey } from '../../constants/shortcuts'
import { useHotkeys, type HotkeyMap } from '../../hooks/useHotkeys'
import { TIMING } from '../../constants/motion'

const { Text } = Typography

interface Props {
  series: TvSeries
  entry: PersonalEntry | undefined
  onChange: (patch: PersonalPatch) => void
  // Notes come from IndexedDB a moment after the first render; the field waits for them
  notesLoaded: boolean
  theme: Theme
  style?: CSSProperties
}

// "Your take": favorite, own rating (½–5 stars stored as 1–10), dropped, notes. Applies at once;
// notes save shortly after typing stops (PersonalProvider). Notes are user text — React text only.
export function PersonalCard({ series, entry, onChange, theme, style, notesLoaded }: Props) {
  const favorite = entry?.favorite === true
  const myRating = entry?.myRating ?? null
  const notesRef = useRef<ComponentRef<typeof Input.TextArea>>(null)
  const [messageApi, holder] = message.useMessage()
  // One toast at a time: a new key press replaces the last confirmation
  const toast = (content: string) =>
    messageApi.open({
      key: 'your-take-key',
      type: 'success',
      content,
      duration: TIMING.shortcutToast / 1000,
    })
  const rate = (stars: number) => () => {
    onChange({ myRating: stars * 2 })
    toast(`Rated ${stars} ★`)
  }
  // Record<ShowDetailShortcutKey<'yourTake'>, …>: a 'yourTake' entry in PAGE_SHORTCUTS.showDetail
  // without a handler fails to compile. Same changes as the mouse (onChange); no Dropped key.
  // useHotkeys skips typing targets (so keys type normally once notes has focus), modifiers and
  // open dialogs.
  const handlers: Record<ShowDetailShortcutKey<'yourTake'>, () => void> = {
    f: () => {
      onChange({ favorite: !favorite })
      toast(favorite ? 'Favorite off' : 'Favorite on')
    },
    '1': rate(1),
    '2': rate(2),
    '3': rate(3),
    '4': rate(4),
    '5': rate(5),
    // The field is disabled while notes load
    n: () => {
      if (notesLoaded) notesRef.current?.focus()
    },
  }
  useHotkeys(handlers as HotkeyMap)
  return (
    <Card id="personal" title="Your take" size="small" {...(style ? { style } : {})}>
      {holder}
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Space wrap size={16} align="center">
          <Button
            id="personal-favorite"
            icon={favorite ? <HeartFilled style={{ color: theme.star }} /> : <HeartOutlined />}
            aria-pressed={favorite}
            onClick={() => onChange({ favorite: !favorite })}
          >
            {favorite ? 'Favorite' : 'Add to favorites'}
          </Button>
          <Space size={8} align="center">
            <Rate
              id="personal-rating"
              allowHalf
              value={myRating != null ? myRating / 2 : 0}
              onChange={(stars) => onChange({ myRating: stars > 0 ? Math.round(stars * 2) : null })}
              aria-label="Your rating"
            />
            {myRating != null && (
              <Button
                type="link"
                size="small"
                style={{ padding: 0 }}
                onClick={() => onChange({ myRating: null })}
              >
                Clear
              </Button>
            )}
          </Space>
          <Space size={8} align="center">
            <Switch
              id="personal-dropped"
              checked={entry?.dropped === true}
              onChange={(dropped) => onChange({ dropped })}
            />
            <label htmlFor="personal-dropped">Dropped</label>
          </Space>
        </Space>
        {myRating != null && (
          <Text id="personal-rating-compare" type="secondary">
            You {myRating}
            {series.voteAverage != null && ` · TMDB ${formatRating(series.voteAverage)}`}
          </Text>
        )}
        <div>
          <label htmlFor="personal-notes" style={{ display: 'block', marginBottom: 4 }}>
            Notes
          </label>
          <Input.TextArea
            ref={notesRef}
            id="personal-notes"
            name="personal-notes"
            value={entry?.notes ?? ''}
            onChange={(e) => onChange({ notes: e.target.value })}
            maxLength={PERSONAL_NOTES_MAX}
            showCount
            autoSize={{ minRows: 2, maxRows: 8 }}
            disabled={!notesLoaded}
            placeholder={
              notesLoaded ? 'Only you can see these — saved in this browser' : 'Loading notes…'
            }
          />
        </div>
      </Space>
    </Card>
  )
}
