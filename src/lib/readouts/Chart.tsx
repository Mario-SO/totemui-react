import { memo, type KeyboardEvent, type PointerEvent } from 'react'
import type { Interval, Owned, Part, Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import { pixels } from '../internal/range.js'
import { project } from '../internal/trace.js'
import Label from './Label.js'
import Scale, { type ScaleProps } from './Scale.js'
import Value from './Value.js'

export type ChartSeries = Readonly<{ id: string; label: string; samples: readonly number[]; tone?: Tone }>
export type ChartReading = Readonly<{
  series: readonly ChartSeries[]
  min: number
  max: number
  range: Interval
  /** The sample under the cursor, or the last one. */
  index: number
}>
export type ChartOM = {
  /** Names and values, at the cursor if there is one. */
  legend?: boolean
  scale?: Part<ChartReading, Owned<ScaleProps, 'min' | 'max' | 'orientation' | 'length'>>
  axis?: Part<ChartReading, Owned<ScaleProps, 'min' | 'max' | 'orientation' | 'length'>>
  grid?: boolean
  /** A level to stay under. */
  threshold?: number
}
export type ChartProps = RootProps & Regions<ChartReading> & {
  label: string
  /** Evenly spaced samples that share both axes. */
  series: readonly ChartSeries[]
  plot?: 'line' | 'stepped' | 'filled'
  min?: number
  max?: number
  /** What the first and last samples stand for. The sample index by default. */
  range?: Interval
  /** Index of the sample to read. */
  cursor?: number
  /** Supply this to let people read samples by pointer or arrow keys. Share it to link charts. */
  onCursorChange?: (index: number | undefined) => void
  format?: (value: number) => string
  /** Plot size in whole pixels. */
  width?: number
  height?: number
  om?: false | ChartOM
}

const tones: readonly Tone[] = ['blue', 'green', 'pink', 'red', 'paper']

/** The newest sample that has a value, so a series still filling in shows where it has got to. */
function latest(samples: readonly number[]) {
  for (let i = samples.length - 1; i >= 0; i--) if (Number.isFinite(samples[i])) return samples[i]
  return NaN
}

function Chart({
  label, series, plot = 'line', min = 0, max = 100, range, cursor, onCursorChange, format = String, width = 320, height = 120, om, ...rest
}: ChartProps) {
  const across = pixels(width, 32), tall = pixels(height, 24)
  const count = Math.max(1, ...series.map(({ samples }) => samples.length))
  const span = range ?? [0, Math.max(1, count - 1)]
  const at = cursor === undefined ? undefined : Math.max(0, Math.min(count - 1, Math.round(cursor)))
  const index = at ?? count - 1
  const reading: ChartReading = { series, min, max, range: span, index }
  const lines = series.map(({ samples }) => project(samples, plot, min, max, across, tall))
  const tone = (i: number) => `var(--tt-${series[i].tone ?? tones[i % tones.length]})`
  const spacing = (across - 3) / Math.max(1, count - 1)
  const yOf = (value: number) => Math.round(tall - 4 - Math.max(0, Math.min(1, (value - min) / (max - min))) * (tall - 7))
  const xOf = (i: number) => 1 + Math.round(i * spacing)
  const reads = series.map(({ label, samples }) => ({ label, value: at === undefined ? latest(samples) : samples[at] }))
  const spoken = reads.map(({ label, value }) => `${label} ${Number.isFinite(value) ? format(value) : 'no data'}`).join(', ')
  const legend = !(om === false || om?.legend === false)
  const grid = !(om === false || om?.grid === false)
  const threshold = om ? om.threshold : undefined

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const place = ((event.clientX - box.left) * across / box.width - 1) / spacing
    onCursorChange?.(Math.max(0, Math.min(count - 1, Math.round(place))))
  }
  function key(event: KeyboardEvent) {
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, PageDown: index - 10, PageUp: index + 10, Home: 0, End: count - 1 }[event.key]
    if (event.key === 'Escape' && at !== undefined) onCursorChange?.(undefined)
    else if (next !== undefined && !event.altKey && !event.ctrlKey && !event.metaKey) {
      onCursorChange?.(Math.max(0, Math.min(count - 1, next)))
      event.preventDefault()
    }
  }
  const role = onCursorChange
    ? {
        role: 'slider', tabIndex: 0, 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': count - 1, 'aria-valuenow': index,
        'aria-valuetext': spoken, onPointerMove: point, onPointerDown: point, onKeyDown: key,
        onPointerLeave: () => onCursorChange(undefined)
      }
    : { role: 'img', 'aria-label': `${label}: ${spoken}` }

  return (
    <Frame {...rest} family="Chart" reading={reading} data-plot={plot}>
      <div className="tt-Chart tt--chart">
        {legend &&
          <div className="tt-Chart" data-part="legend" aria-hidden="true">
            {reads.map(({ label, value }, i) =>
              <span key={series[i].id} className="tt-Chart">
                <i className="tt-Chart" style={{ background: tone(i) }} />
                <Label text={label} tone="muted" /><Value treatment="plain" value={Number.isFinite(value) ? format(value) : '--'} />
              </span>)}
          </div>}
        {om && om.scale &&
          <div className="tt-Chart" data-part="scale">
            {renderPart(om.scale, reading, props => <Scale format={format} {...props} orientation="vertical" min={min} max={max} length={tall - 6} />)}
          </div>}
        <div className="tt-Chart" data-part="plot" {...role}>
          <svg className="tt-Chart" width={across} height={tall} aria-hidden="true" shapeRendering="crispEdges">
            {grid && [0, .25, .5, .75, 1].map(part =>
              <path key={part} className="tt-Chart" data-part="grid" d={`M1 ${yOf(min + part * (max - min))}.5H${across - 1}`} />)}
            {plot === 'filled' && lines.map(({ checker }, i) =>
              checker && <path key={series[i].id} className="tt-Chart" data-part="fill" d={checker} fill={tone(i)} opacity=".4" />)}
            {threshold !== undefined && <path className="tt-Chart" data-part="threshold" d={`M1 ${yOf(threshold)}.5H${across - 1}`} />}
            {/* The first series goes on top. */}
            {lines.map(({ trace }, i) =>
              trace && <path key={series[i].id} className="tt-Chart" data-part="trace" d={trace} fill={tone(i)} />).reverse()}
            {at !== undefined && <>
              <rect className="tt-Chart" data-part="cursor" x={xOf(at)} width="1" height={tall} />
              {reads.map(({ value }, i) => Number.isFinite(value) &&
                <rect key={series[i].id} className="tt-Chart" data-part="point" x={xOf(at) - 2} y={yOf(value) - 2} width="5" height="5" stroke={tone(i)} />)}
            </>}
          </svg>
        </div>
        {om && om.axis &&
          <div className="tt-Chart" data-part="axis">
            {renderPart(om.axis, reading, props => <Scale {...props} min={span[0]} max={span[1]} length={across - 2} />)}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(Chart)
