import { it, expect } from 'vitest'
import { MOTION, TIMING, transition } from './motion'

it('transition: the value, or none under reduced motion', () => {
  expect(transition(MOTION.bottomNav, false)).toBe('transform 0.25s ease')
  expect(transition(MOTION.bottomNav, true)).toBe('none')
})

it('TIMING values are positive whole milliseconds', () => {
  for (const ms of Object.values(TIMING)) expect(Number.isInteger(ms) && ms > 0).toBe(true)
})
