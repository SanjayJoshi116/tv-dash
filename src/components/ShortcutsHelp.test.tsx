// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { ShortcutsHelp } from './ShortcutsHelp'
import { restoreBrowser, stubBrowser } from '../pages/pageTest.fixture'

beforeEach(stubBrowser)
afterEach(restoreBrowser)

const labels = (section: HTMLElement) =>
  within(section)
    .getAllByRole('term')
    .map((t) => t.textContent)

it('global group: quick switcher, go-to keys in nav order, then the rest', async () => {
  render(<ShortcutsHelp open onClose={() => {}} />)
  const global = await screen.findByRole('region', { name: 'Everywhere' })
  expect(labels(global)).toEqual([
    'Quick switcher (jump to a show, person, page or command)',
    'Go to Dashboard',
    'Go to Shows',
    'Go to Statistics',
    'Search shows',
    'Next theme',
    'Show keyboard shortcuts',
  ])
})

it('page groups are titled with the page name from the table', async () => {
  render(<ShortcutsHelp open onClose={() => {}} />)
  const detail = await screen.findByRole('region', { name: 'Show Detail page' })
  expect(labels(detail)).toEqual([
    'Show watched before',
    'Show watched after',
    'Toggle favorite',
    'Rate 1 star',
    'Rate 2 stars',
    'Rate 3 stars',
    'Rate 4 stars',
    'Rate 5 stars',
    'Focus notes',
  ])
})
