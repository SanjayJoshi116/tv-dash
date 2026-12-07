// Boot source: the bundled synthetic demo set, dev builds only (`?data=demo`, or `?data=demo-edge`
// for the set with the edge rows — v0.4.223; for the visit, never saved). Internal to src/data (lint-fenced).
import { fetchTimer } from '../utils/loadTiming'
import { errorMessage } from '../utils/errorMessage'
import type { BootSource } from './bootSources'

export const demoBoot: BootSource = {
  id: 'demo',
  tryBoot: async (ctx, signal) => {
    // The `import.meta.env.DEV &&` must stay inline here, in this shape: Vite 8's bundler doesn't
    // inline a helper, and only a literal `false && …` at this `if` drops the demo chunk from a
    // production build (the `?data=` test after it is inline too, no helper)
    if (
      import.meta.env.DEV &&
      /^demo(-edge)?$/.test(new URLSearchParams(window.location.search).get('data') ?? '')
    ) {
      const imported = fetchTimer()
      const edge = new URLSearchParams(window.location.search).get('data') === 'demo-edge'
      const { DEMO_CSV, DEMO_EDGE_CSV } = await import('../demo/demoCsv')
      if (signal.aborted) return true
      ctx.set({ source: { kind: 'demo', phase: 'ready' } })
      try {
        if (
          await ctx.apply(edge ? DEMO_EDGE_CSV : DEMO_CSV, 'demo', Date.now(), signal, imported())
        )
          ctx.set({ loading: false })
      } catch (err) {
        // The demo set no longer parses (e.g. a stricter parser): say so instead of loading forever
        if (!signal.aborted)
          ctx.set({
            data: [],
            warnings: [],
            error: { kind: 'parse', message: errorMessage(err) },
            loading: false,
          })
      }
      return true
    }
    return false
  },
}
