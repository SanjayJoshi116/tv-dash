// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { SidebarMenu } from './SidebarMenu'
import { restoreBrowser, stubBrowser } from '../pages/pageTest.fixture'

beforeEach(stubBrowser)
afterEach(restoreBrowser)

const menu = (collapsed: boolean) =>
  render(<SidebarMenu collapsed={collapsed} selectedKey="/" isDark={false} onNavigate={vi.fn()} />)

// The accessible name is antd's icon label + the page name ("video-camera Shows"): it ends at the
// page name, so the aria-hidden hint isn't part of it
it('expanded: each item shows its go-to key as a hint; the name stays the page name', () => {
  menu(false)
  const shows = screen.getByRole('menuitem', { name: /Shows$/ })
  expect(shows.getAttribute('aria-description')).toBe('Shortcut: G then S')
  expect(shows.hasAttribute('aria-keyshortcuts')).toBe(false)
  expect(shows.textContent).toContain('G S')
  expect(
    screen.getByRole('menuitem', { name: /Statistics$/ }).getAttribute('aria-description')
  ).toBe('Shortcut: G then T')
})

it('collapsed: the tooltip has the label and the hint', async () => {
  menu(true)
  const items = screen.getAllByRole('menuitem')
  const stats = items.find((i) => i.getAttribute('aria-description') === 'Shortcut: G then T')
  expect(stats).toBeDefined()
  if (stats) fireEvent.mouseEnter(stats)
  const tip = await screen.findByRole('tooltip')
  expect(tip.textContent).toContain('Statistics')
  expect(tip.textContent).toContain('G T')
})
