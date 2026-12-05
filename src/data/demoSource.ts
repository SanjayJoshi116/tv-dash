// Boot source: the bundled synthetic demo set, dev builds only (`?data=demo`, for the visit — never
// saved). Internal to src/data (lint-fenced).
import { fetchTimer } from '../utils/loadTiming'
import { errorMessage } from '../utils/errorMessage'
import type { BootSource } from './bootSources'

export const demoBoot: BootSource = {
  id: 'demo',
  tryBoot: async (ctx, signal) => {
    // The `import.meta.env.DEV &&` must stay inline here, in this shape: Vite 8's bundler doesn't
    // inline a helper, and only a literal `false && …` at this `if` drops the demo chunk from a
    // production build
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('data') === 'demo') {
      const imported = fetchTimer()
      const { DEMO_CSV } = await import('../demo/demoCsv')
      if (signal.aborted) return true
      ctx.set({ source: { kind: 'demo', phase: 'ready' } })
      try {
        if (await ctx.apply(DEMO_CSV, 'demo', Date.now(), signal, imported()))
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
