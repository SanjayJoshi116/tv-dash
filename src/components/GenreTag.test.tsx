// @vitest-environment jsdom
import { it, expect, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { GenreTag } from './GenreTag'
import { genreTagColor } from '../constants/colors'

afterEach(cleanup)

it('Drama: icon (hidden from screen readers) and the name, in its genre color', () => {
  const { container } = render(<GenreTag genre="Drama" />)
  expect(screen.getByText('Drama')).toBeTruthy()
  const icon = container.querySelector('.anticon')
  expect(icon?.getAttribute('aria-hidden')).toBe('true')
  expect(container.querySelector('.ant-tag')?.className).toContain(
    `ant-tag-${genreTagColor('Drama')}`
  )
})

it('icon={false}: name only', () => {
  const { container } = render(<GenreTag genre="Drama" icon={false} />)
  expect(screen.getByText('Drama')).toBeTruthy()
  expect(container.querySelector('.anticon')).toBeNull()
})

it.each(['Telenovela', 'constructor'])('unknown genre %s: text only, no icon', (genre) => {
  const { container } = render(<GenreTag genre={genre} />)
  expect(screen.getByText(genre)).toBeTruthy()
  expect(container.querySelector('.anticon')).toBeNull()
})
