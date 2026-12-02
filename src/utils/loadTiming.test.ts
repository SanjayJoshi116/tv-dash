import { describe, it, expect, vi, afterEach } from 'vitest'
import { MEASURE, formatLoadTiming, markDataShown, markFirstChart, recordLoad, recordMeasure, resetMilestones } from './loadTiming'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  performance.clearMeasures()
  resetMilestones()
})

const measures = (name: string) => performance.getEntriesByName(name, 'measure') as PerformanceMeasure[]

describe('recordMeasure', () => {
  it('records a measure with its detail, replacing the previous one of the same name', () => {
    recordMeasure('tvdash:test', 1, 5, { origin: 'network' })
    recordMeasure('tvdash:test', 2, 9, { origin: 'cache' })
    const all = measures('tvdash:test')
    expect(all).toHaveLength(1)
    expect(all[0].duration).toBe(7)
    expect(all[0].detail).toEqual({ origin: 'cache' })
  })

  it('never throws without performance.measure', () => {
    vi.stubGlobal('performance', { now: () => 0 })
    expect(() => recordMeasure('tvdash:test', 0, 1)).not.toThrow()
  })

  it('never throws when the browser rejects the options form', () => {
    vi.spyOn(performance, 'measure').mockImplementation(() => { throw new TypeError('no options') })
    expect(() => recordMeasure('tvdash:test', 0, 1)).not.toThrow()
  })
})

describe('recordLoad', () => {
  it('a fetch and a parse measure, back to back, with origin / worker / bytes', () => {
    recordLoad({ origin: 'network', fetchMs: 80, parseMs: 30, worker: true }, 10, 1234)
    const [fetch] = measures(MEASURE.fetch)
    const [parse] = measures(MEASURE.parse)
    expect(fetch.startTime).toBe(10)
    expect(fetch.duration).toBe(80)
    expect(parse.startTime).toBe(90)
    expect(parse.duration).toBe(30)
    expect(parse.detail).toEqual({ origin: 'network', worker: true, bytes: 1234 })
  })

  it('nothing parsed (a 304) → the fetch measure only', () => {
    recordLoad({ origin: 'network', fetchMs: 5, parseMs: null, worker: false }, 0, 0)
    expect(measures(MEASURE.fetch)).toHaveLength(1)
    expect(measures(MEASURE.parse)).toHaveLength(0)
  })
})

describe('milestones', () => {
  it('are recorded once per page load, from the time origin', () => {
    markDataShown()
    markDataShown()
    markFirstChart()
    expect(measures(MEASURE.dataShown)).toHaveLength(1)
    expect(measures(MEASURE.dataShown)[0].startTime).toBe(0)
    expect(measures(MEASURE.firstChart)).toHaveLength(1)
  })
})

describe('formatLoadTiming', () => {
  it('rounds to whole milliseconds and names the worker', () => {
    expect(formatLoadTiming({ origin: 'network', fetchMs: 84.4, parseMs: 30.6, worker: false })).toBe('fetch 84 ms · parse 31 ms')
    expect(formatLoadTiming({ origin: 'local', fetchMs: 3, parseMs: 420, worker: true })).toBe('fetch 3 ms · parse 420 ms (worker)')
    expect(formatLoadTiming({ origin: 'network', fetchMs: 12, parseMs: null, worker: false })).toBe('fetch 12 ms')
  })
})
