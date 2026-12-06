// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { POSTER_MORPH_NAME, clearMorphCards, clearMorphNames, nameMorphSource } from './posterMorph'

afterEach(() => {
  document.body.innerHTML = ''
})

const nameOf = (id: string) =>
  (
    document.getElementById(id)?.style as
      (CSSStyleDeclaration & { viewTransitionName?: string }) | undefined
  )?.viewTransitionName ?? ''

// The Dashboard can show one show twice: two links with a poster each, and a hero (Show Detail)
const page = () => {
  document.body.innerHTML = `
    <a id="a"><img id="poster-a" data-morph="card"></a>
    <a id="b"><img id="poster-b" data-morph="card"></a>
    <img id="hero" data-morph="hero">`
  const hero = document.getElementById('hero')
  if (hero)
    (hero.style as CSSStyleDeclaration & { viewTransitionName: string }).viewTransitionName =
      POSTER_MORPH_NAME
}

it('only the clicked link’s poster carries the name; the hero gives it up', () => {
  page()
  const a = document.getElementById('a')
  if (a) nameMorphSource(a)
  expect(nameOf('poster-a')).toBe(POSTER_MORPH_NAME)
  expect(nameOf('poster-b')).toBe('')
  expect(nameOf('hero')).toBe('')
})

it('a later click moves the name; after the navigation no card keeps it', () => {
  page()
  const a = document.getElementById('a')
  const b = document.getElementById('b')
  if (a) nameMorphSource(a)
  if (b) nameMorphSource(b)
  expect(nameOf('poster-a')).toBe('')
  expect(nameOf('poster-b')).toBe(POSTER_MORPH_NAME)
  clearMorphCards()
  expect(nameOf('poster-b')).toBe('')
})

it('clearMorphNames: no poster keeps the name, the hero included (WatchOrderNav `[` / `]`)', () => {
  page()
  const a = document.getElementById('a')
  if (a) nameMorphSource(a)
  clearMorphNames()
  expect(nameOf('poster-a')).toBe('')
  expect(nameOf('hero')).toBe('')
})
