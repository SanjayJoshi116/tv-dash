import { Modal, Typography } from 'antd'
import { useTheme } from '../ThemeContext'
import { PAGE_SHORTCUTS, SHORTCUTS } from '../constants/shortcuts'
import { FONT, SPACING } from '../constants/layout'
import { formatKeys } from '../utils/platform'

const { Text } = Typography

// Global keys first (untitled — they work everywhere), then one titled group per page
const GROUPS: { title: string | null; items: readonly { keys: string; label: string }[] }[] = [
  { title: null, items: SHORTCUTS },
  ...Object.values(PAGE_SHORTCUTS).map((g) => ({ title: `${g.title} page`, items: g.items })),
]

interface Props {
  open: boolean
  onClose: () => void
}

// `?` cheat sheet. antd closes it on Escape and returns focus to where it was.
export function ShortcutsHelp({ open, onClose }: Props) {
  const theme = useTheme()
  const kbd = {
    display: 'inline-block',
    minWidth: 22,
    padding: `0 ${SPACING.xs + 2}px`,
    border: `1px solid ${theme.borderColor}`,
    borderBottomWidth: 2,
    borderRadius: 4,
    background: theme.headerBg,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontSize: FONT.small,
    lineHeight: '20px',
    textAlign: 'center' as const,
  }

  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Keyboard shortcuts" width={400}>
      {GROUPS.map(({ title, items }) => (
        <section
          key={title ?? 'global'}
          aria-label={title ?? 'Everywhere'}
          style={{ marginTop: title ? SPACING.lg : 0 }}
        >
          {title && (
            <Text strong style={{ display: 'block', fontSize: FONT.body }}>
              {title}
            </Text>
          )}
          <dl style={{ margin: 0 }}>
            {items.map(({ keys, label }) => (
              <div
                key={keys}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: `${SPACING.sm}px 0`,
                  borderBottom: `1px solid ${theme.borderColor}`,
                }}
              >
                <dt>
                  <Text>{label}</Text>
                </dt>
                <dd style={{ margin: 0, display: 'flex', gap: SPACING.xs, alignItems: 'center' }}>
                  {/* 'Mod+k' is one chord (Ctrl K / ⌘ K), not a sequence */}
                  {(keys.startsWith('Mod+') ? [formatKeys(keys)] : keys.split(' ')).map((k, i) => (
                    <span key={i} style={{ display: 'contents' }}>
                      {i > 0 && (
                        <Text type="secondary" style={{ fontSize: FONT.small }}>
                          then
                        </Text>
                      )}
                      <kbd style={kbd}>{k}</kbd>
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <Text
        type="secondary"
        style={{ display: 'block', marginTop: SPACING.md, fontSize: FONT.small }}
      >
        Shortcuts are off while typing in a field and when Ctrl, ⌘ or Alt is held (so keys typed
        with AltGr, e.g. [ ] on a German layout, don&apos;t work — use the on-page buttons). The one
        exception is {formatKeys('Mod+k')}, which works everywhere — in fields and over other
        dialogs too.
      </Text>
    </Modal>
  )
}
