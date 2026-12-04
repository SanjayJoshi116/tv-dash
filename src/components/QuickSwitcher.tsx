import { useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Input, Modal, Typography } from 'antd'
import {
  QuestionCircleOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'
import type { TvData, TvId } from '../types/series'
import { useTheme } from '../ThemeContext'
import { useSuspendShortcuts } from '../hooks/useShortcutsSuspended'
import { buildSuggestionIndex, suggest } from '../utils/suggestions'
import { showName } from '../utils/derive'
import { showsLink } from '../utils/showsLink'
import { PosterThumb } from './PosterThumb'
import { ShowLink } from './ShowLink'
import { FONT, SPACING } from '../constants/layout'
import { focusOnOpen } from '../utils/a11y'
import { useGo } from '../routes/useGo'
import { showPath, type AppTo } from '../routes/paths'

const { Text } = Typography

const QUICK_SWITCHER_INPUT_ID = 'quick-switcher-input'
const LISTBOX_ID = 'quick-switcher-results'

interface Item {
  key: string
  group: 'Shows' | 'Actors' | 'Creators' | null
  label: string
  // Only /shows/<integer id> or showsLink({ q }) — never a URL built from CSV text
  to: AppTo
  // Set on a row that opens a show: its label is a <ShowLink> (new tab, copy link, prefetch)
  tvId?: TvId
  icon: ReactNode
}

interface Props {
  open: boolean
  onClose: () => void
  data: TvData
}

// Ctrl/⌘ K dialog: one search field (combobox) over a grouped listbox — shows, actors, creators,
// then "Search all shows for '…'", then (a typo, no show name matched) "Did you mean <name>?".
// ↑ ↓ / Home / End move the active row, Enter opens it. Mounted content is destroyed on close
// (fresh query each time); antd restores focus on close. Shortcuts are suspended while it's open.
export function QuickSwitcher({ open, onClose, data }: Props) {
  useSuspendShortcuts(open)
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      destroyOnHidden
      width="min(560px, calc(100vw - 32px))"
      style={{ top: 64 }}
      styles={{ body: { padding: 0 } }}
      title={null}
      afterOpenChange={focusOnOpen(QUICK_SWITCHER_INPUT_ID)}
    >
      <SwitcherBody data={data} onClose={onClose} />
    </Modal>
  )
}

function SwitcherBody({ data, onClose }: { data: TvData; onClose: () => void }) {
  const goTo = useGo()
  const theme = useTheme()
  const index = useMemo(() => buildSuggestionIndex(data), [data])
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const query = text.trim()

  const items = useMemo<Item[]>(() => {
    const r = suggest(index, text)
    const q = query
    const list: Item[] = [
      ...r.shows.map((s): Item => ({
        key: `show-${s.tvId}`,
        group: 'Shows',
        label: showName(s),
        to: showPath(s.tvId),
        tvId: s.tvId,
        icon: (
          <PosterThumb
            series={s}
            width={24}
            height={36}
            iconSize={12}
            bg={theme.posterFallbackBg}
            radius={3}
          />
        ),
      })),
      ...r.actors.map((name): Item => ({
        key: `actor-${name}`,
        group: 'Actors',
        label: name,
        to: showsLink({ q: name }),
        icon: <UserOutlined />,
      })),
      ...r.creators.map((name): Item => ({
        key: `creator-${name}`,
        group: 'Creators',
        label: name,
        to: showsLink({ q: name }),
        icon: <TeamOutlined />,
      })),
    ]
    if (q)
      list.push({
        key: 'search-all',
        group: null,
        label: `Search all shows for '${q}'`,
        to: showsLink({ q }),
        icon: <SearchOutlined />,
      })
    // A typo (no show name matched): the closest show, last (v0.4.129)
    const dym = r.didYouMean
    if (dym)
      list.push({
        key: `did-you-mean-${dym.tvId}`,
        group: null,
        label: `Did you mean ${showName(dym)}?`,
        to: showPath(dym.tvId),
        tvId: dym.tvId,
        icon: <QuestionCircleOutlined />,
      })
    return list
  }, [index, text, query, theme.posterFallbackBg])

  const current = Math.min(active, items.length - 1)
  const optionId = (i: number) => `quick-switcher-option-${i}`

  const go = (item: Item | undefined) => {
    if (!item) return
    onClose()
    goTo(item.to)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // IME composition (e.g. Japanese): Enter / arrows confirm or move inside the input method
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    const last = items.length - 1
    const next =
      e.key === 'ArrowDown'
        ? Math.min(last, current + 1)
        : e.key === 'ArrowUp'
          ? Math.max(0, current - 1)
          : e.key === 'Home' && e.ctrlKey
            ? 0
            : e.key === 'End' && e.ctrlKey
              ? last
              : null
    if (next != null) {
      e.preventDefault()
      setActive(next)
      document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(items[current])
    }
  }

  const heading = (label: string) => (
    <div
      role="presentation"
      style={{
        padding: `${SPACING.sm}px ${SPACING.md}px ${SPACING.xs}px`,
        fontSize: FONT.small,
        opacity: 0.65,
        fontWeight: 600,
      }}
    >
      {label}
    </div>
  )

  return (
    <div>
      <div style={{ padding: SPACING.md, borderBottom: `1px solid ${theme.borderColor}` }}>
        <Input
          id={QUICK_SWITCHER_INPUT_ID}
          name="quick-switcher"
          size="large"
          prefix={<SearchOutlined />}
          placeholder="Jump to a show, actor or creator…"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={items.length > 0}
          aria-controls={LISTBOX_ID}
          aria-autocomplete="list"
          aria-activedescendant={items.length ? optionId(current) : undefined}
          aria-label="Quick switcher search"
          autoComplete="off"
        />
      </div>
      <div
        id={LISTBOX_ID}
        role="listbox"
        aria-label="Results"
        style={{ maxHeight: 'min(60vh, 440px)', overflowY: 'auto', padding: `${SPACING.xs}px 0` }}
      >
        {!query && items.length > 0 && heading('Recently watched')}
        {items.map((item, i) => (
          <div key={item.key}>
            {query && item.group && item.group !== items[i - 1]?.group && heading(item.group)}
            <div
              id={optionId(i)}
              role="option"
              aria-selected={i === current}
              tabIndex={-1}
              onMouseMove={() => setActive(i)}
              onClick={() => go(item)}
              // The combobox input handles the keys (aria-activedescendant); a click is the only other way in
              onKeyDown={() => {}}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: SPACING.md,
                padding: `6px ${SPACING.md}px`,
                cursor: 'pointer',
                background: i === current ? theme.borderColor : undefined,
              }}
            >
              <span
                style={{
                  width: 24,
                  display: 'inline-flex',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {item.icon}
              </span>
              {item.tvId != null ? (
                // A real link (v0.4.132): the link itself navigates (stopPropagation: the row's click
                // doesn't too); a plain click also closes the dialog, a modified one (new tab) leaves it
                // open. tabIndex -1: focus stays in the combobox, which handles the keys
                <ShowLink
                  tvId={item.tvId}
                  ariaLabel={item.label}
                  tabIndex={-1}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey)
                      onClose()
                  }}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <Text ellipsis style={{ display: 'block' }}>
                    {item.label}
                  </Text>
                </ShowLink>
              ) : (
                <Text ellipsis style={{ flex: 1, minWidth: 0 }}>
                  {item.label}
                </Text>
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <Text type="secondary" style={{ display: 'block', padding: SPACING.md }}>
            No shows yet
          </Text>
        )}
      </div>
    </div>
  )
}
