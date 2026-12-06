import type { ReactElement, ReactNode } from 'react'
import { BUCKET_KEYS, type Bucket, type TvId } from '../../types/series'
import { Tabs, Typography } from 'antd'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  type PieLabelRenderProps,
} from 'recharts'
import {
  countLabel,
  formatAxisValue,
  formatCount,
  formatDuration,
  formatDurationAxis,
  formatRating,
  truncate,
} from '../../utils/format'
import { completionColor } from '../../constants/colors'
import type { Theme } from '../../types/theme'
import type { DrillTarget } from '../../utils/statsNav'
import type { ChartTab } from '../../utils/chartTabs'
import { AnimatedPie } from './AnimatedPie'
import { ChartEmpty } from './ChartCard'
import { statusIcon } from '../StatusTag'
import { listLabel, pointer, showLabel } from './chartHints'
import type { ChartId } from './chartCount'
import type { ChartRows } from './chartRows'
import { numberTooltip, type ChartTooltipProps } from './tooltipProps'
import type { PersonalRatingRows } from '../../utils/personalStats'
import { ShowLink } from '../ShowLink'
import { FONT } from '../../constants/layout'
import { TIMING } from '../../constants/motion'

const { Text } = Typography

// Everything a chart renders from, built once (memoized) by ChartsSection
export interface ChartContext {
  rows: ChartRows
  genreColors: string[]
  statusColors: string[]
  theme: Theme
  tooltip: ChartTooltipProps
  // Rating vs Popularity tooltip content (a stable element — see ScatterTooltipContent)
  scatterTooltip: ReactElement
  // The user's own ratings vs TMDB (personal data) — separate from `rows`, so a note edit never
  // recomputes every chart
  personalRows: PersonalRatingRows
  myRatingTooltip: ReactElement
  reducedMotion: boolean
  md: boolean
  chartHeight: number
  barHeight: number
  yAxisWidth: number
  onDrill: (target: DrillTarget) => void
}

export interface ChartRender {
  // Nothing to plot → the card shows `emptyText` at `height` instead of `node`
  empty: boolean
  emptyText: string
  height: number
  node: ReactNode
}

// The same rows as a table (View as table): label + formatted values, and the drill-down target
// the chart element opens (null = not drillable → plain text)
export interface ChartTableColumn {
  key: string
  title: string
}
export interface ChartTableRow {
  key: string
  label: string
  values: Record<string, string>
  target: DrillTarget | null
}
export interface ChartTableData {
  labelTitle: string
  columns: ChartTableColumn[]
  rows: ChartTableRow[]
}

export interface ChartDef {
  id: ChartId
  tab: ChartTab
  title: string
  subtitle?: string
  span: { xs: number; md: number }
  render: (ctx: ChartContext) => ChartRender
  // Built from the same rows and per-row targets as `render`, so a chart element and its table row
  // can't disagree
  table: (ctx: ChartContext) => ChartTableData
}

// Recharts chart-level onClick → the clicked category's index (bar / area charts: the whole
// category band is the target, not only the — possibly tiny — bar). Recharts 3 gives the index as
// a string ("3"), Recharts 2 gave a number: both read as a number here
type ChartClickState = { activeTooltipIndex?: number | string | null | undefined } | null

// Axis labels are truncated at the tick only (rows keep full names for drill-down)
const TICK_NAME = (v: string) => truncate(String(v))
const TICK_NAME_18 = (v: string) => truncate(String(v), 18)
const MARGIN = { top: 5, right: 10, bottom: 5, left: 0 }
// A 0–10 rating axis: the ticks Recharts 2 drew, kept explicit (Recharts 3 adds a 9 next to the 10)
const RATING_TICKS = [0, 3, 6, 10]
const HALF = { xs: 24, md: 12 }
const FULL = { xs: 24, md: 24 }

const axisTick = (ctx: ChartContext) => ({ fill: ctx.theme.chartText, fontSize: FONT.caption })
const showsTip = (v: number) => [countLabel(v, ['show', 'shows']), 'Count']
const hoursLabel = (v: number) => [`${formatCount(v)}h`, 'Hours watched']

// No positive value to plot (an all-zero bucket list draws only axes)
const noValues = (rows: readonly Bucket<unknown>[]) => rows.every((r) => !(r.value > 0))

// Chart-level onClick for a list of rows: row → target (null = not drillable, e.g. an empty band)
const drillRow =
  <T,>(ctx: ChartContext, rows: readonly T[], toTarget: (row: T) => DrillTarget | null) =>
  (state: ChartClickState) => {
    const raw = state?.activeTooltipIndex
    const i = raw == null || raw === '' ? NaN : Number(raw)
    const row = Number.isInteger(i) && i >= 0 ? rows[i] : undefined
    const target = row !== undefined ? toTarget(row) : null
    if (target) ctx.onDrill(target)
  }

// Props of a chart whose category band drills: the click handler, a pointer, and mouse moves
// handled at once. Recharts 3 throttles them to an animation frame by default, so a click right
// after the pointer arrives — a tap on a phone, which has no hover — found no active category yet
const drillable = <T,>(
  ctx: ChartContext,
  rows: readonly T[],
  toTarget: (row: T) => DrillTarget | null
) => ({ onClick: drillRow(ctx, rows, toTarget), style: pointer, throttledEvents: [] })

// Horizontal "N shows per name" bar chart — Languages, Networks, Actors, Creators. `toTarget`
// null = not drillable: Actors / Creators have no exact filter (a search for the name would also
// match other fields and list more shows than the bar counts)
function countBarChart<T extends Bucket<string>>(
  ctx: ChartContext,
  items: T[],
  color: string,
  toTarget: ((row: T) => DrillTarget) | null,
  ariaLabel?: string
) {
  const tick = axisTick(ctx)
  return (
    <ResponsiveContainer
      width="100%"
      height={ctx.barHeight}
      debounce={TIMING.chartResizeDebounce}
      aria-label={ariaLabel}
    >
      <BarChart
        data={items}
        layout="vertical"
        margin={MARGIN}
        {...(toTarget ? drillable(ctx, items, toTarget) : {})}
      >
        <CartesianGrid strokeDasharray="3 3" stroke={ctx.theme.chartGrid} />
        <XAxis type="number" tick={tick} allowDecimals={false} tickFormatter={formatAxisValue} />
        <YAxis
          type="category"
          dataKey={BUCKET_KEYS.key}
          width={ctx.yAxisWidth}
          tick={tick}
          tickFormatter={TICK_NAME}
        />
        <Tooltip
          {...ctx.tooltip}
          formatter={numberTooltip(showsTip)}
          {...(toTarget ? { labelFormatter: listLabel } : {})}
        />
        <Bar
          isAnimationActive={!ctx.reducedMotion}
          dataKey={BUCKET_KEYS.value}
          name="Shows"
          fill={color}
          radius={[0, 3, 3, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}

// Vertical bar chart over category rows — Age Ratings, First Air Year, Seasons Depth, Watch Time
// by Release Year, Rating Distribution. `target` makes the whole category band drillable (null
// rows aren't); `yTick` formats the value axis (default: whole numbers only)
interface ColumnChart<T> {
  name: string
  color: string
  formatter: (v: number) => string[]
  target?: (row: T) => DrillTarget | null
  yTick?: (v: number) => string
  interval?: 'preserveStartEnd'
  ariaLabel?: string
}
function columnBarChart<T extends Bucket<string | number>>(
  ctx: ChartContext,
  rows: T[],
  o: ColumnChart<T>
) {
  const tick = axisTick(ctx)
  return (
    <ResponsiveContainer
      width="100%"
      height={ctx.barHeight}
      debounce={TIMING.chartResizeDebounce}
      aria-label={o.ariaLabel}
    >
      <BarChart data={rows} margin={MARGIN} {...(o.target ? drillable(ctx, rows, o.target) : {})}>
        <CartesianGrid strokeDasharray="3 3" stroke={ctx.theme.chartGrid} />
        <XAxis
          dataKey={BUCKET_KEYS.key}
          tick={tick}
          {...(o.interval ? { interval: o.interval } : {})}
        />
        <YAxis
          tick={tick}
          {...(o.yTick ? {} : { allowDecimals: false })}
          tickFormatter={o.yTick ?? formatAxisValue}
        />
        <Tooltip
          {...ctx.tooltip}
          formatter={numberTooltip(o.formatter)}
          {...(o.target ? { labelFormatter: listLabel } : {})}
        />
        <Bar
          isAnimationActive={!ctx.reducedMotion}
          dataKey={BUCKET_KEYS.value}
          name={o.name}
          fill={o.color}
          radius={[3, 3, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
// Value axes: compact from 10,000 ("12.3K"); tooltips / tables keep the full number
const hoursTick = (v: number) => `${formatAxisValue(v)}h`

const pct = (percent: unknown) => `${(Number(percent ?? 0) * 100).toFixed(0)}%`
const genrePieLabel = ({ name, percent }: PieLabelRenderProps) =>
  `${String(name ?? '')} ${pct(percent)}`
const statusPieLabel = ({ percent }: PieLabelRenderProps) => pct(percent)

// Per-row drill targets — shared by each chart's click handler and its table links
type Row<K extends keyof ChartRows> = ChartRows[K][number]
const genreTarget = (r: Bucket<string>): DrillTarget => ({ kind: 'shows', link: { genre: r.key } })
const statusLegendIcon = (name: string) => statusIcon(name, { marginRight: 4 })
const statusTarget = (r: Row<'statuses'>): DrillTarget => ({
  kind: 'shows',
  link: { status: r.key },
})
const languageTarget = (r: Row<'languages'>): DrillTarget => ({
  kind: 'shows',
  link: { language: r.code },
})
const yearTarget = (r: Bucket<number>): DrillTarget => ({
  kind: 'shows',
  link: { years: [r.key, r.key] },
})
const showTarget = (r: { tvId: TvId }): DrillTarget => ({ kind: 'show', tvId: r.tvId })
const decadeTarget = (r: Row<'decades'>): DrillTarget => ({
  kind: 'shows',
  link: { years: [r.from, r.to] },
})
const ratingTarget = (r: Row<'ratings'>): DrillTarget | null =>
  r.value ? { kind: 'shows', link: { rating: [r.min, r.max] } } : null
const networkTarget = (r: Row<'networks'>): DrillTarget => ({
  kind: 'shows',
  link: { network: r.key },
})
const noTarget = (): null => null

const SHOWS_COL: ChartTableColumn = { key: 'shows', title: 'Shows' }
const HOURS_COL: ChartTableColumn = { key: 'hours', title: 'Hours watched' }
// One value column per row (label + formatted value + drill target)
function valueTable<T>(
  labelTitle: string,
  column: ChartTableColumn,
  rows: readonly T[],
  label: (r: T) => string,
  value: (r: T) => string,
  target: (r: T) => DrillTarget | null
): ChartTableData {
  return {
    labelTitle,
    columns: [column],
    rows: rows.map((r, i) => ({
      key: `${i}`,
      label: label(r),
      values: { [column.key]: value(r) },
      target: target(r),
    })),
  }
}
const PCT_COL: ChartTableColumn = { key: 'pct', title: 'Episodes watched' }
const hoursCell = (v: number) => `${formatCount(v)}h`
const pctCell = (v: number) => `${v}%`
// A Bucket list as a table: its key as the label, its value formatted for the column
const bucketTable = <T extends Bucket<string | number>>(
  labelTitle: string,
  column: ChartTableColumn,
  rows: readonly T[],
  format: (v: number) => string,
  target: (r: T) => DrillTarget | null
) =>
  valueTable(
    labelTitle,
    column,
    rows,
    (r) => String(r.key),
    (r) => format(r.value),
    target
  )

// The Statistics charts in page order (= CHART_IDS), grouped into tabs by `tab`. A new chart = a
// row here + its id in chartCount.ts + its rows in chartRows.ts.
export const CHARTS: readonly ChartDef[] = [
  {
    id: 'genres',
    table: (ctx) => bucketTable('Genre', SHOWS_COL, ctx.rows.genres, formatCount, genreTarget),
    tab: 'overview',
    title: 'Top Genres',
    span: HALF,
    render: (ctx) => ({
      empty: noValues(ctx.rows.genres),
      emptyText: 'No genre data',
      height: ctx.chartHeight,
      node: (
        <AnimatedPie
          data={ctx.rows.genres}
          colors={ctx.genreColors}
          height={ctx.chartHeight}
          ariaLabel="Top genres pie chart"
          outerRadius={ctx.md ? 95 : 75}
          label={ctx.md ? genrePieLabel : false}
          tooltip={ctx.tooltip}
          onSliceClick={(i) => ctx.rows.genres[i] && ctx.onDrill(genreTarget(ctx.rows.genres[i]))}
        />
      ),
    }),
  },
  {
    id: 'status',
    table: (ctx) => bucketTable('Status', SHOWS_COL, ctx.rows.statuses, formatCount, statusTarget),
    tab: 'overview',
    title: 'Status Breakdown',
    span: HALF,
    render: (ctx) => ({
      empty: noValues(ctx.rows.statuses),
      emptyText: 'No status data',
      height: ctx.chartHeight,
      node: (
        <AnimatedPie
          data={ctx.rows.statuses}
          colors={ctx.statusColors}
          height={ctx.chartHeight}
          ariaLabel="Show status breakdown donut chart"
          innerRadius={ctx.md ? 55 : 40}
          outerRadius={ctx.md ? 95 : 75}
          label={statusPieLabel}
          legendIcon={statusLegendIcon}
          tooltip={ctx.tooltip}
          onSliceClick={(i) =>
            ctx.rows.statuses[i] && ctx.onDrill(statusTarget(ctx.rows.statuses[i]))
          }
        />
      ),
    }),
  },
  {
    id: 'languages',
    table: (ctx) =>
      bucketTable('Language', SHOWS_COL, ctx.rows.languages, formatCount, languageTarget),
    tab: 'overview',
    title: 'Language Breakdown',
    span: HALF,
    render: (ctx) => ({
      empty: noValues(ctx.rows.languages),
      emptyText: 'No language data',
      height: ctx.barHeight,
      node: countBarChart(
        ctx,
        ctx.rows.languages,
        ctx.theme.chartColors[7],
        languageTarget,
        'Language breakdown bar chart'
      ),
    }),
  },
  {
    id: 'ageRatings',
    table: (ctx) =>
      bucketTable('Age rating', SHOWS_COL, ctx.rows.ageRatings, formatCount, noTarget),
    tab: 'overview',
    title: 'Age Rating Distribution',
    span: HALF,
    render: (ctx) => ({
      empty: noValues(ctx.rows.ageRatings),
      emptyText: 'No age rating data',
      height: ctx.barHeight,
      node: columnBarChart(ctx, ctx.rows.ageRatings, {
        name: 'Shows',
        color: ctx.theme.chartColors[8],
        formatter: showsTip,
        ariaLabel: 'Age rating distribution bar chart',
      }),
    }),
  },
  {
    id: 'firstAirYear',
    table: (ctx) =>
      bucketTable('First air year', SHOWS_COL, ctx.rows.byYear, formatCount, yearTarget),
    tab: 'overview',
    title: 'Shows by First Air Year',
    span: FULL,
    render: (ctx) => ({
      empty: noValues(ctx.rows.byYear),
      emptyText: 'No first-air year data',
      height: ctx.barHeight,
      node: columnBarChart(ctx, ctx.rows.byYear, {
        name: 'Shows',
        color: ctx.theme.chartColors[1],
        formatter: showsTip,
        target: yearTarget,
        interval: 'preserveStartEnd',
      }),
    }),
  },
  {
    id: 'topWatchTime',
    table: (ctx) =>
      valueTable(
        'Show',
        { key: 'time', title: 'Watch time' },
        ctx.rows.topShows,
        (r) => r.name,
        (r) => formatDuration(r.mins),
        showTarget
      ),
    tab: 'watchtime',
    title: 'Top 10 by Watch Time',
    span: HALF,
    render: (ctx) => {
      const tick = axisTick(ctx)
      const rows = ctx.rows.topShows
      return {
        empty: !rows.some((r) => r.mins > 0),
        emptyText: 'No watch time data',
        height: ctx.barHeight,
        node: (
          <>
            <ResponsiveContainer
              width="100%"
              height={ctx.barHeight}
              debounce={TIMING.chartResizeDebounce}
            >
              <BarChart
                data={rows}
                layout="vertical"
                margin={MARGIN}
                {...drillable(ctx, rows, showTarget)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={ctx.theme.chartGrid} />
                <XAxis type="number" tick={tick} tickFormatter={formatDurationAxis} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={ctx.yAxisWidth}
                  tick={tick}
                  tickFormatter={TICK_NAME_18}
                />
                <Tooltip
                  {...ctx.tooltip}
                  formatter={numberTooltip((v) => [formatDuration(v), 'Watch time'])}
                  labelFormatter={showLabel}
                />
                <Bar
                  isAnimationActive={!ctx.reducedMotion}
                  dataKey="mins"
                  name="Watch time"
                  fill={ctx.theme.chartColors[4]}
                  radius={[0, 3, 3, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
            <Text type="secondary" style={{ fontSize: FONT.caption }}>
              Sorted by total runtime watched
            </Text>
          </>
        ),
      }
    },
  },
  {
    id: 'seasonsDepth',
    table: (ctx) =>
      bucketTable('Seasons watched', SHOWS_COL, ctx.rows.depth, formatCount, noTarget),
    tab: 'watchtime',
    title: 'Seasons Watched Depth',
    subtitle: 'Shows by seasons watched',
    span: HALF,
    render: (ctx) => ({
      empty: noValues(ctx.rows.depth),
      emptyText: 'No seasons watched yet',
      height: ctx.barHeight,
      node: columnBarChart(ctx, ctx.rows.depth, {
        name: 'Shows',
        color: ctx.theme.chartColors[9],
        formatter: showsTip,
      }),
    }),
  },
  {
    id: 'decadeWatchTime',
    table: (ctx) => bucketTable('Decade', HOURS_COL, ctx.rows.decades, hoursCell, decadeTarget),
    tab: 'watchtime',
    title: 'Watch Time by Decade',
    subtitle: 'Hours watched, grouped by show era',
    span: FULL,
    render: (ctx) => {
      const tick = axisTick(ctx)
      const rows = ctx.rows.decades
      const fill = ctx.theme.token.colorPrimary
      return {
        empty: noValues(rows),
        emptyText: 'No watch time data',
        height: ctx.chartHeight,
        node: (
          <ResponsiveContainer
            width="100%"
            height={ctx.chartHeight}
            debounce={TIMING.chartResizeDebounce}
          >
            <AreaChart
              data={rows}
              margin={{ top: 10, right: 20, bottom: 5, left: 0 }}
              {...drillable(ctx, rows, decadeTarget)}
            >
              <defs>
                <linearGradient id="decadeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={fill} stopOpacity={0.7} />
                  <stop offset="95%" stopColor={fill} stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={ctx.theme.chartGrid} />
              <XAxis dataKey={BUCKET_KEYS.key} tick={tick} />
              <YAxis tick={tick} tickFormatter={hoursTick} />
              <Tooltip
                {...ctx.tooltip}
                cursor={{ stroke: ctx.theme.chartGrid }}
                formatter={numberTooltip(hoursLabel)}
                labelFormatter={listLabel}
              />
              <Area
                isAnimationActive={!ctx.reducedMotion}
                type="monotone"
                dataKey={BUCKET_KEYS.value}
                stroke={fill}
                strokeWidth={2}
                fill="url(#decadeGradient)"
                dot={{ fill, r: 4 }}
                // Click-through: Recharts 3 draws the hovered point above the others; the click
                // must land on the point beneath and reach the chart's onClick (the band drills)
                activeDot={{ r: 6, pointerEvents: 'none' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ),
      }
    },
  },
  {
    id: 'yearWatchTime',
    table: (ctx) =>
      bucketTable('Release year', HOURS_COL, ctx.rows.yearWatch, hoursCell, yearTarget),
    tab: 'watchtime',
    title: 'Watch Time by Release Year',
    subtitle: 'Hours watched per year',
    span: FULL,
    render: (ctx) => ({
      empty: noValues(ctx.rows.yearWatch),
      emptyText: 'No watch time data',
      height: ctx.barHeight,
      node: columnBarChart(ctx, ctx.rows.yearWatch, {
        name: 'Hours',
        color: ctx.theme.chartColors[3],
        formatter: hoursLabel,
        target: yearTarget,
        interval: 'preserveStartEnd',
        yTick: hoursTick,
      }),
    }),
  },
  {
    id: 'ratingDistribution',
    table: (ctx) => bucketTable('Rating', SHOWS_COL, ctx.rows.ratings, formatCount, ratingTarget),
    tab: 'ratings',
    title: 'Rating Distribution',
    span: HALF,
    render: (ctx) => ({
      empty: noValues(ctx.rows.ratings),
      emptyText: 'No rating data',
      height: ctx.barHeight,
      node: columnBarChart(ctx, ctx.rows.ratings, {
        name: 'Shows',
        color: ctx.theme.chartColors[0],
        formatter: showsTip,
        target: ratingTarget,
      }),
    }),
  },
  {
    id: 'ratingPopularity',
    table: (ctx) => ({
      labelTitle: 'Show',
      columns: [
        { key: 'rating', title: 'Rating' },
        { key: 'popularity', title: 'Popularity' },
      ],
      rows: ctx.rows.scatter.map((r, i) => ({
        key: `${i}`,
        label: r.name,
        values: { rating: formatRating(r.x), popularity: formatCount(Math.round(r.y)) },
        target: showTarget(r),
      })),
    }),
    tab: 'ratings',
    title: 'Rating vs Popularity',
    subtitle: 'Each dot is a show',
    span: HALF,
    render: (ctx) => {
      const tick = axisTick(ctx)
      const rows = ctx.rows.scatter
      return {
        empty: rows.length === 0,
        emptyText: 'No rated shows with popularity data',
        height: ctx.barHeight,
        node: (
          <ResponsiveContainer
            width="100%"
            height={ctx.barHeight}
            debounce={TIMING.chartResizeDebounce}
          >
            <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ctx.theme.chartGrid} />
              <XAxis
                type="number"
                dataKey="x"
                name="Rating"
                domain={[0, 10]}
                ticks={RATING_TICKS}
                tick={tick}
                label={{
                  value: 'Rating',
                  position: 'insideBottom',
                  offset: -10,
                  fill: ctx.theme.chartText,
                  fontSize: FONT.caption,
                }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="Popularity"
                tick={tick}
                tickFormatter={formatAxisValue}
              />
              <Tooltip content={ctx.scatterTooltip} cursor={{ stroke: ctx.theme.chartGrid }} />
              <Scatter
                isAnimationActive={!ctx.reducedMotion}
                data={rows}
                fill={ctx.theme.chartColors[0]}
                opacity={0.65}
                cursor="pointer"
                onClick={(_, i) => rows[i] && ctx.onDrill(showTarget(rows[i]))}
              />
            </ScatterChart>
          </ResponsiveContainer>
        ),
      }
    },
  },
  {
    id: 'myRating',
    table: (ctx) => ({
      labelTitle: 'Show',
      columns: [
        { key: 'mine', title: 'You' },
        { key: 'tmdb', title: 'TMDB' },
      ],
      rows: ctx.personalRows.points.map((r, i) => ({
        key: `${i}`,
        label: r.name,
        values: { mine: String(r.y), tmdb: formatRating(r.x) },
        target: showTarget(r),
      })),
    }),
    tab: 'ratings',
    title: 'Your rating vs TMDB',
    subtitle: 'Each dot is a show you rated — above the line you liked it more',
    span: HALF,
    render: (ctx) => {
      const tick = axisTick(ctx)
      const rows = ctx.personalRows.points
      return {
        empty: rows.length === 0,
        emptyText: 'No shows rated by you yet — rate them on their pages to compare with TMDB',
        height: ctx.barHeight,
        node: (
          <ResponsiveContainer
            width="100%"
            height={ctx.barHeight}
            debounce={TIMING.chartResizeDebounce}
          >
            <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ctx.theme.chartGrid} />
              <XAxis
                type="number"
                dataKey="x"
                name="TMDB"
                domain={[0, 10]}
                ticks={RATING_TICKS}
                tick={tick}
                label={{
                  value: 'TMDB rating',
                  position: 'insideBottom',
                  offset: -10,
                  fill: ctx.theme.chartText,
                  fontSize: FONT.caption,
                }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="You"
                domain={[0, 10]}
                ticks={RATING_TICKS}
                tick={tick}
              />
              <ReferenceLine
                segment={[
                  { x: 0, y: 0 },
                  { x: 10, y: 10 },
                ]}
                stroke={ctx.theme.chartGrid}
                strokeDasharray="4 4"
                ifOverflow="hidden"
              />
              <Tooltip content={ctx.myRatingTooltip} cursor={{ stroke: ctx.theme.chartGrid }} />
              <Scatter
                isAnimationActive={!ctx.reducedMotion}
                data={rows}
                fill={ctx.theme.chartColors[1]}
                opacity={0.7}
                cursor="pointer"
                onClick={(_, i) => rows[i] && ctx.onDrill(showTarget(rows[i]))}
              />
            </ScatterChart>
          </ResponsiveContainer>
        ),
      }
    },
  },
  {
    id: 'disagreement',
    table: (ctx) => ({
      labelTitle: 'Show',
      columns: [
        { key: 'gap', title: 'Difference' },
        { key: 'mine', title: 'You' },
        { key: 'tmdb', title: 'TMDB' },
      ],
      rows: ctx.personalRows.disagreements.map((r) => ({
        key: String(r.tvId),
        label: r.name,
        values: { gap: formatRating(r.gap), mine: String(r.mine), tmdb: formatRating(r.tmdb) },
        target: showTarget(r),
      })),
    }),
    tab: 'ratings',
    title: 'Where you disagree most',
    subtitle: 'Biggest gaps between your rating and TMDB’s',
    span: HALF,
    render: (ctx) => {
      const rows = ctx.personalRows.disagreements
      return {
        empty: rows.length === 0,
        // Every rated show matching TMDB is not a disagreement
        emptyText:
          ctx.personalRows.points.length > 0
            ? 'Your ratings match TMDB’s for every show you rated'
            : 'No shows rated by you yet — rate them on their pages to compare with TMDB',
        height: ctx.barHeight,
        node: (
          <ol
            id="disagreement-list"
            style={{ margin: 0, paddingInlineStart: 20, minHeight: ctx.barHeight }}
          >
            {rows.map((r) => (
              <li key={r.tvId} style={{ marginBottom: 8 }}>
                <ShowLink
                  tvId={r.tvId}
                  ariaLabel={`${r.name}: you ${r.mine}, TMDB ${formatRating(r.tmdb)}, ${formatRating(r.gap)} apart`}
                >
                  <span style={{ fontWeight: 500 }}>{r.name}</span>
                </ShowLink>
                <span style={{ color: ctx.theme.chartText, marginLeft: 8, fontSize: FONT.small }}>
                  You {r.mine} · TMDB {formatRating(r.tmdb)} · {r.mine > r.tmdb ? '+' : '−'}
                  {formatRating(r.gap)}
                </span>
              </li>
            ))}
          </ol>
        ),
      }
    },
  },
  {
    id: 'genreCompletion',
    table: (ctx) => bucketTable('Genre', PCT_COL, ctx.rows.genreCompletion, pctCell, genreTarget),
    tab: 'ratings',
    title: 'Completion Rate by Genre',
    subtitle: '% episodes watched',
    span: FULL,
    render: (ctx) => {
      const tick = axisTick(ctx)
      const rows = ctx.rows.genreCompletion
      return {
        // A 0% bar is still data: empty only without genres
        empty: rows.length === 0,
        emptyText: 'No genre data',
        height: ctx.barHeight,
        node: (
          <ResponsiveContainer
            width="100%"
            height={ctx.barHeight}
            debounce={TIMING.chartResizeDebounce}
          >
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 5, right: 20, bottom: 5, left: 0 }}
              {...drillable(ctx, rows, genreTarget)}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={ctx.theme.chartGrid} />
              <XAxis type="number" domain={[0, 100]} tick={tick} tickFormatter={(v) => `${v}%`} />
              <YAxis
                type="category"
                dataKey={BUCKET_KEYS.key}
                width={ctx.yAxisWidth}
                tick={tick}
                tickFormatter={TICK_NAME_18}
              />
              <Tooltip
                {...ctx.tooltip}
                formatter={numberTooltip((v) => [`${v}%`, 'Completion'])}
                labelFormatter={listLabel}
              />
              <Bar
                isAnimationActive={!ctx.reducedMotion}
                dataKey={BUCKET_KEYS.value}
                name="Completion"
                radius={[0, 3, 3, 0]}
              >
                {rows.map((entry, i) => (
                  <Cell key={i} fill={completionColor(entry.value, ctx.theme)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ),
      }
    },
  },
  {
    id: 'networks',
    table: (ctx) =>
      bucketTable('Network', SHOWS_COL, ctx.rows.networks, formatCount, networkTarget),
    tab: 'people',
    title: 'Top Networks',
    span: HALF,
    render: (ctx) => ({
      empty: noValues(ctx.rows.networks),
      emptyText: 'No network data',
      height: ctx.barHeight,
      node: countBarChart(
        ctx,
        ctx.rows.networks,
        ctx.theme.chartColors[2],
        networkTarget,
        'Top networks bar chart'
      ),
    }),
  },
  {
    id: 'people',
    // Actors then creators; no exact filter for a person → no links
    table: (ctx) => ({
      labelTitle: 'Name',
      columns: [
        { key: 'role', title: 'Role' },
        { key: 'shows', title: 'Shows' },
      ],
      rows: [
        ...ctx.rows.actors.map((r, i) => ({
          key: `a${i}`,
          label: r.key,
          values: { role: 'Actor', shows: String(r.value) },
          target: null,
        })),
        ...ctx.rows.creators.map((r, i) => ({
          key: `c${i}`,
          label: r.key,
          values: { role: 'Creator', shows: String(r.value) },
          target: null,
        })),
      ],
    }),
    tab: 'people',
    title: 'Top Actors & Creators',
    span: HALF,
    render: (ctx) => {
      const { actors, creators } = ctx.rows
      return {
        // One card with inner tabs: empty only when both lists are
        empty: actors.length === 0 && creators.length === 0,
        emptyText: 'No actor or creator data',
        height: ctx.barHeight,
        node: (
          <Tabs
            size="small"
            destroyOnHidden
            items={[
              {
                key: 'actors',
                label: 'Actors',
                children: actors.length ? (
                  countBarChart(ctx, actors, ctx.theme.chartColors[5], null)
                ) : (
                  <ChartEmpty text="No actor data" height={ctx.barHeight} />
                ),
              },
              {
                key: 'creators',
                label: 'Creators',
                children: creators.length ? (
                  countBarChart(ctx, creators, ctx.theme.chartColors[6], null)
                ) : (
                  <ChartEmpty text="No creator data" height={ctx.barHeight} />
                ),
              },
            ]}
          />
        ),
      }
    },
  },
]
