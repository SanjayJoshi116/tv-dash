// @vitest-environment jsdom
import { createElement } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { activateOnKey } from './a11y'

afterEach(cleanup)

function setup() {
  const fn = vi.fn()
  const view = render(
    createElement('div', { role: 'button', tabIndex: 0, ...activateOnKey(fn) }, 'Open')
  )
  return { fn, el: screen.getByRole('button'), view }
}

describe('activateOnKey', () => {
  it('Enter fires once on keydown; an auto-repeated Enter is ignored', () => {
    const { fn, el } = setup()
    expect(fireEvent.keyDown(el, { key: 'Enter' })).toBe(false) // default prevented
    expect(fn).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(el, { key: 'Enter', repeat: true })
    fireEvent.keyDown(el, { key: 'Enter', repeat: true })
    fireEvent.keyUp(el, { key: 'Enter' })
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('Space fires on keyup only, and its keydown default is prevented (no scroll)', () => {
    const { fn, el } = setup()
    expect(fireEvent.keyDown(el, { key: ' ' })).toBe(false)
    expect(fn).not.toHaveBeenCalled()
    fireEvent.keyDown(el, { key: ' ', repeat: true })
    expect(fn).not.toHaveBeenCalled()
    fireEvent.keyUp(el, { key: ' ' })
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('a Space keyup without its keydown here does nothing (pressed elsewhere)', () => {
    const { fn, el } = setup()
    fireEvent.keyUp(el, { key: ' ' })
    expect(fn).not.toHaveBeenCalled()
  })

  it('a re-render between Space press and release still fires', () => {
    const { fn, el, view } = setup()
    fireEvent.keyDown(el, { key: ' ' })
    view.rerender(
      createElement('div', { role: 'button', tabIndex: 0, ...activateOnKey(fn) }, 'Open')
    )
    fireEvent.keyUp(el, { key: ' ' })
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('other keys are ignored and keep their default', () => {
    const { fn, el } = setup()
    for (const key of ['a', 'Tab', 'Escape', 'ArrowDown']) {
      expect(fireEvent.keyDown(el, { key })).toBe(true)
      fireEvent.keyUp(el, { key })
    }
    expect(fn).not.toHaveBeenCalled()
  })
})
