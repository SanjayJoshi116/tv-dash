import { expect, it, vi } from 'vitest'
import { handleSkippedViewTransitions } from './viewTransitions'

it('a skipped transition’s rejected `ready` is handled; the transition is returned as is', async () => {
  const unhandled = vi.fn()
  process.on('unhandledRejection', unhandled)
  const update = vi.fn()
  const transition = {
    ready: Promise.reject(new DOMException('Transition was skipped', 'AbortError')),
    finished: Promise.resolve(),
  }
  const doc = { startViewTransition: vi.fn(() => transition) } as unknown as Document
  handleSkippedViewTransitions(doc)
  const returned = (
    doc as unknown as { startViewTransition: (u: () => void) => unknown }
  ).startViewTransition(update)
  expect(returned).toBe(transition)
  await new Promise((r) => setTimeout(r, 0))
  expect(unhandled).not.toHaveBeenCalled()
  process.off('unhandledRejection', unhandled)
})

it('no View Transitions: nothing is installed', () => {
  const doc = {} as Document
  handleSkippedViewTransitions(doc)
  expect('startViewTransition' in doc).toBe(false)
})
