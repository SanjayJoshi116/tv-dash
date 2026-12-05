// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SourceOfferNotice, describeOffer } from './SourceOfferNotice'

afterEach(cleanup)

it("names the other tab's file and calls back on each answer", () => {
  const accept = vi.fn()
  const dismiss = vi.fn()
  render(
    <SourceOfferNotice
      offer={{ kind: 'local', name: 'shows.csv' }}
      accept={accept}
      dismiss={dismiss}
    />
  )
  expect(screen.getByText('Another tab switched to shows.csv — switch here too?')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Switch' }))
  expect(accept).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
  expect(dismiss).toHaveBeenCalledOnce()
})

it("back to the site's data: says this tab's file is no longer remembered", () => {
  expect(describeOffer({ kind: 'site', forgotten: 'shows.csv' })).toEqual({
    message: "Another tab switched to the site's data — switch here too?",
    description:
      'shows.csv is no longer remembered: this tab keeps showing it until you switch or reload.',
  })
})
