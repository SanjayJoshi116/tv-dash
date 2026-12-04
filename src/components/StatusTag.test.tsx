// @vitest-environment jsdom
import { it, expect, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StatusTag, statusIcon } from './StatusTag'

afterEach(cleanup)

it('shows the icon (hidden from screen readers) and the label', () => {
  const { container } = render(<StatusTag status="Canceled" />)
  expect(screen.getByText('Canceled')).toBeTruthy()
  const icon = container.querySelector('.anticon')
  expect(icon?.getAttribute('aria-hidden')).toBe('true')
})

it('shows the description on hover and on keyboard focus', async () => {
  render(<StatusTag status="Canceled" />)
  const tag = screen.getByText('Canceled').closest('.ant-tag') as HTMLElement
  expect(tag.tabIndex).toBe(0)
  fireEvent.mouseEnter(tag)
  expect(await screen.findByText('No further seasons planned')).toBeTruthy()
  cleanup()
  render(<StatusTag status="Canceled" />)
  fireEvent.focus(screen.getByText('Canceled').closest('.ant-tag') as HTMLElement)
  expect(await screen.findByText('No further seasons planned')).toBeTruthy()
})

it('plain: description in title, no tab stop', () => {
  render(<StatusTag status="Canceled" plain />)
  const tag = screen.getByText('Canceled').closest('.ant-tag') as HTMLElement
  expect(tag.getAttribute('title')).toBe('No further seasons planned')
  expect(tag.hasAttribute('tabindex')).toBe(false)
})

it.each(['Hiatus', 'constructor'])(
  'unknown status %s: text only, no icon, no description',
  (status) => {
    const { container } = render(<StatusTag status={status} />)
    expect(screen.getByText(status)).toBeTruthy()
    expect(container.querySelector('.anticon')).toBeNull()
    expect(container.querySelector('.ant-tag')?.hasAttribute('tabindex')).toBe(false)
    expect(statusIcon(status)).toBeNull()
  }
)
