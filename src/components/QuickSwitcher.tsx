import { useMemo, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Input, Modal, Typography } from 'antd'
import {
  BarChartOutlined,
  BgColorsOutlined,
  FolderOpenOutlined,
  QuestionCircleOutlined,
  ReloadOutlined,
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
import { focusOnOpen, isPlainClick } from '../utils/a11y'
import { useGo } from '../routes/useGo'
import { showPath, type AppTo } from '../routes/paths'
import { NAV_PAGES } from '../routes/pages'
import { pageLink } from '../routes/search'
import { CHART_TABS, CHART_TAB_LABELS, DEFAULT_CHART_TAB } from '../utils/chartTabs'
import { COMMANDS, type CommandId } from '../constants/commands'
import { normalizeText } from '../utils/fuzzy'
import { formatKeyHint } from '../utils/platform'

const { Text } = Typography

const QUICK_SWITCHER_INPUT_ID = 'quick-switcher-input'
const LISTBOX_ID = 'quick-switcher-results'

interface Item {
  key: string
  group: 'Shows' | 'Actors' | 'Creators' | 'Pages' | 'Commands' | null
  label: string
  // Only /shows/<integer id>, showsLink({ q }) or a page path / pageLink() — never a URL built from
  // CSV text. Absent on a command row (`run` instead)
  to?: AppTo
  // Set on a row that opens a show: its label is a <ShowLink> (new tab, copy link, prefetch)
  tvId?: TvId
  // A page row: its label is a real <Link> (new tab, copy link)
  pageLink?: boolean
  // A command row: runs it (useAppCommands); `keys` = its global shortcut, shown as a hint
  run?: () => void
  keys?: string
  icon: ReactNode
}

// Rows from tables (pages, commands), case- and accent-insensitive: a label that starts with the
// query first, then one containing it, then a keyword match; table order breaks ties. A few per
// group. The tables are static, so their text is normalized once (indexRows), not per keystroke.
interface Row {
  label: string
  keywords: string
}
interface IndexedRow<R> {
  row: R
  label: string
  all: string
}
const GROUP_LIMIT = 3

const indexRows = <R extends Row>(rows: readonly R[]): readonly IndexedRow<R>[] =>
  rows.map((row) => ({
    row,
    label: normalizeText(row.label),
    all: normalizeText(`${row.label} ${row.keywords}`),
  }))

function matchRows<R>(index: readonly IndexedRow<R>[], query: string): R[] {
  const q = normalizeText(query)
  if (!q) return []
  const rank = ({ label, all }: IndexedRow<R>): number =>
    label.startsWith(q) ? 0 : label.includes(q) ? 1 : all.includes(q) ? 2 : 3
  return index
    .map((x) => ({ row: x.row, r: rank(x) }))
    .filter((x) => x.r < 3)
    .sort((a, b) => a.r - b.r)
    .slice(0, GROUP_LIMIT)
    .map((x) => x.row)
}

// Every nav page, then every other Statistics chart group ("Statistics › Ratings", a pageLink).
// The first group (Overview) is plain /stats — the Statistics row itself; a row of its own would
// be a duplicate that pushes a real group out of the few shown
interface PageEntry extends Row {
  key: string
  to: AppTo
  icon: ReactNode
}
const PAGE_INDEX = indexRows<PageEntry>([
  ...NAV_PAGES.map(({ page, path, nav: { label, icon: Icon } }) => ({
    key: `page-${page}`,
    label,
    keywords: 'page go',
    to: path,
    icon: <Icon />,
  })),
  ...CHART_TABS.filter((tab) => tab !== DEFAULT_CHART_TAB).map((tab) => ({
    key: `stats-${tab}`,
    label: `Statistics › ${CHART_TAB_LABELS[tab].full}`,
    keywords: 'stats chart tab',
    to: pageLink('statistics', { tab }),
    icon: <BarChartOutlined />,
  })),
])
const COMMAND_INDEX = indexRows(COMMANDS)

const COMMAND_ICONS: Record<CommandId, ReactNode> = {
  nextTheme: <BgColorsOutlined />,
  refresh: <ReloadOutlined />,
  openFile: <FolderOpenOutlined />,
  shortcuts: <QuestionCircleOutlined />,
}

interface Props {
  open: boolean
  onClose: () => void
  data: TvData
  // The app commands' actions (useAppCommands)
  commands: Record<CommandId, () => void>
}

// Ctrl/⌘ K dialog: one search field (combobox) over a grouped listbox — shows, actors, creators,
// pages, commands, then "Search all shows for '…'", then (a typo, no show name matched) "Did you
// mean <name>?".
// ↑ ↓ / Home / End move the active row, Enter opens it. Mounted content is destroyed on close
// (fresh query each time); antd restores focus on close. Shortcuts are suspended while it's open.
export function QuickSwitcher({ open, onClose, data, commands }: Props) {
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
      <SwitcherBody data={data} onClose={onClose} commands={commands} />
    </Modal>
  )
}

function SwitcherBody({ data, onClose, commands }: Omit<Props, 'open'>) {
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
      ...matchRows(PAGE_INDEX, q).map((p): Item => ({
        key: p.key,
        group: 'Pages',
        label: p.label,
        to: p.to,
        pageLink: true,
        icon: p.icon,
      })),
      ...matchRows(COMMAND_INDEX, q).map((c): Item => ({
        key: `command-${c.id}`,
        group: 'Commands',
        label: c.label,
        run: commands[c.id],
        ...('shortcut' in c ? { keys: c.shortcut } : {}),
        icon: COMMAND_ICONS[c.id],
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
  }, [index, text, query, theme.posterFallbackBg, commands])

  const current = Math.min(active, items.length - 1)
  const optionId = (i: number) => `quick-switcher-option-${i}`

  // A show row is a real link: the link navigates (stopPropagation: the row's click doesn't
  // too); a plain click also closes the dialog, a modified one (new tab) leaves it open
  const onLinkClick = (e: MouseEvent) => {
    e.stopPropagation()
    if (isPlainClick(e)) onClose()
  }
  // A page row's plain click is the row's (go(item) → useGo: a page change cross-fades, a row for
  // the page you're on — /stats?tab=… on /stats — stays instant); preventDefault stops the
  // <Link>'s own navigation. A modified click (new tab) is the link's alone
  const onPageLinkClick = (e: MouseEvent) => {
    if (isPlainClick(e)) e.preventDefault()
    else e.stopPropagation()
  }

  // Synchronous: a command such as Open a file needs this Enter / click's user activation
  const go = (item: Item | undefined) => {
    if (!item) return
    onClose()
    if (item.run) item.run()
    else if (item.to) goTo(item.to)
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
          placeholder="Jump to a show, person, page or command…"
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
              aria-keyshortcuts={item.keys}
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
                // A real link (v0.4.132, onLinkClick). tabIndex -1: focus stays in the combobox,
                // which handles the keys
                <ShowLink
                  tvId={item.tvId}
                  ariaLabel={item.label}
                  tabIndex={-1}
                  onClick={onLinkClick}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <Text ellipsis style={{ display: 'block' }}>
                    {item.label}
                  </Text>
                </ShowLink>
              ) : item.pageLink && item.to ? (
                // A page row is a real link too (new tab, copy link); a plain click goes through the row
                <Link
                  to={item.to}
                  aria-label={item.label}
                  tabIndex={-1}
                  onClick={onPageLinkClick}
                  style={{ flex: 1, minWidth: 0, color: 'inherit' }}
                >
                  <Text ellipsis style={{ display: 'block' }}>
                    {item.label}
                  </Text>
                </Link>
              ) : (
                <Text ellipsis style={{ flex: 1, minWidth: 0 }}>
                  {item.label}
                </Text>
              )}
              {item.keys && (
                // The command's shortcut (aria-hidden: the option's name is the label;
                // aria-keyshortcuts carries the key)
                <Text
                  type="secondary"
                  aria-hidden
                  style={{ fontSize: FONT.caption, flexShrink: 0 }}
                >
                  {formatKeyHint(item.keys)}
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
