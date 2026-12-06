// @vitest-environment jsdom
import type { CSSProperties } from 'react'
import { it, expect, vi, afterEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ShowLink } from './ShowLink'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'
import { tvId } from '../utils/series.fixture'
import { POSTER_MORPH_NAME } from '../utils/posterMorph'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  window.history.replaceState(null, '', '/')
})

const link = (props: { plain?: boolean; style?: CSSProperties; onClick?: () => void } = {}) => {
  stubMatchMedia(false)
  render(
    <MemoryRouter>
      <ShowLink tvId={tvId(12)} ariaLabel="Open Dark" {...props}>
        Dark
      </ShowLink>
    </MemoryRouter>
  )
  return screen.getByRole('link', { name: 'Open Dark' })
}

it('is a link to the show in the plain card look by default', () => {
  const a = link()
  expect(a.getAttribute('href')).toBe('/shows/12')
  expect(a.style.color).toBe('inherit')
  expect(a.style.textDecoration).toBe('none')
})

it('plain={false}: no plain look, so the theme link color applies; its own style still merges', () => {
  const a = link({ plain: false, style: { fontWeight: 500 } })
  expect(a.getAttribute('href')).toBe('/shows/12')
  expect(a.style.color).toBe('')
  expect(a.style.textDecoration).toBe('')
  expect(a.style.fontWeight).toBe('500')
})

type Named = CSSStyleDeclaration & { viewTransitionName?: string }
// Show Detail's hero, named for the morph (utils/posterMorph.ts)
const hero = () => {
  const img = document.createElement('img')
  img.dataset.morph = 'hero'
  ;(img.style as Named).viewTransitionName = POSTER_MORPH_NAME
  document.body.append(img)
  return img
}

it('a plain click on the show already open: no navigation, the hero keeps its name', () => {
  const img = hero()
  window.history.replaceState(null, '', '/shows/12')
  const onClick = vi.fn()
  const a = link({ onClick })
  fireEvent.click(a)
  expect((img.style as Named).viewTransitionName).toBe(POSTER_MORPH_NAME)
  expect(onClick).toHaveBeenCalledOnce()
})

it('a plain click on another show takes the name from the hero', () => {
  const img = hero()
  window.history.replaceState(null, '', '/shows/13')
  fireEvent.click(link())
  expect((img.style as Named).viewTransitionName).toBe('')
})
