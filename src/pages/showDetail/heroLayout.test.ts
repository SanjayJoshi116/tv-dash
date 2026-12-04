import { describe, it, expect } from 'vitest'
import { heroLayout } from './heroLayout'

describe('heroLayout', () => {
  it('xs / sm: poster above the text, full width', () => {
    expect(heroLayout({ xs: true })).toEqual({ direction: 'column', posterWidth: '100%' })
    expect(heroLayout({ sm: true })).toEqual({ direction: 'column', posterWidth: '100%' })
    expect(heroLayout({})).toEqual({ direction: 'column', posterWidth: '100%' })
  })

  it('md / lg: poster beside the text, 200px', () => {
    expect(heroLayout({ sm: true, md: true })).toEqual({ direction: 'row', posterWidth: 200 })
    expect(heroLayout({ sm: true, md: true, lg: true })).toEqual({
      direction: 'row',
      posterWidth: 200,
    })
  })

  it('xl and up: 260px', () => {
    expect(heroLayout({ sm: true, md: true, lg: true, xl: true })).toEqual({
      direction: 'row',
      posterWidth: 260,
    })
    expect(heroLayout({ sm: true, md: true, lg: true, xl: true, xxl: true })).toEqual({
      direction: 'row',
      posterWidth: 260,
    })
  })
})
