import { memo, type CSSProperties } from 'react'
import type { Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { pixels } from '../internal/range.js'
import Label from './Label.js'
import Value, { type ValueProps } from './Value.js'

export type SparklineReading = Readonly<{
  samples: readonly number[]
  plot: 'line' | 'stepped' | 'bars' | 'filled'
  min: number
  max: number
  latest: number | undefined
  low: number | undefined
  high: number | undefined
}>
export type SparklineOM = {
  window?: Part<SparklineReading, number>
  latest?: Part<SparklineReading, Owned<ValueProps, 'value'>>
  extrema?: Part<SparklineReading, true>
}
export type SparklineProps = RootProps & Regions<SparklineReading> & {
  samples: readonly number[]
  plot?: SparklineReading['plot']
  min?: number
  max?: number
  /** Plot size in whole pixels. */
  width?: number
  height?: number
  om?: false | SparklineOM
}

const colors = { line: 'blue', stepped: 'green', bars: 'pink', filled: 'red' }
type Point = { x: number; y: number; value: number }

function project(samples: readonly number[], plot: SparklineReading['plot'], min: number, max: number,
  width: number, height: number) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || !(min < max)) {
    throw new RangeError('Sparkline requires finite bounds with min < max')
  }
  // A connected trace occupies one vertical interval per pixel column, even
  // when many samples project to the same x. Keep both ends of each spike.
  const top = new Uint16Array(width).fill(height)
  const bottom = new Uint16Array(width)
  const fill = new Uint16Array(width).fill(height - 1)
  function mark(x: number, y: number) {
    top[x] = Math.min(top[x], y)
    bottom[x] = Math.max(bottom[x], y)
  }

  let low: Point | undefined
  let high: Point | undefined
  let latest: Point | undefined
  let count = 0
  const spacing = samples.length > 1 ? (width - 3) / (samples.length - 1) : width - 3
  for (let i = 0; i < samples.length; i++) {
    const value = samples[i]
    if (!Number.isFinite(value)) continue
    count++
    const x = samples.length === 1 ? width - 2 : 1 + Math.round(i * spacing)
    const fraction = Math.max(0, Math.min(1, (value - min) / (max - min)))
    const y = Math.round(height - 4 - fraction * (height - 7))
    const point = { x, y, value }
    if (!low || value < low.value) low = point
    if (!high || value > high.value) high = point

    mark(x, y)
    if (plot === 'bars') {
      if (spacing >= 4) {
        mark(x - 1, y)
        mark(x + 1, y)
      }
    } else if (latest) {
      const dx = x - latest.x
      const dy = y - latest.y
      if (plot === 'stepped') {
        for (let column = latest.x + 1; column <= x; column++) mark(column, latest.y)
      } else {
        // Round distance along the dominant axis, breaking ties toward the next point.
        const steps = Math.max(dx, Math.abs(dy))
        for (let j = 1; j < steps; j++) {
          mark(latest.x + Math.round(j * dx / steps),
            latest.y + Math.sign(dy) * Math.round(j * Math.abs(dy) / steps))
        }
        if (plot === 'filled') {
          for (let j = 0; j < dx; j++) {
            fill[latest.x + j] = Math.round(latest.y + j * dy / dx) + 2
          }
        }
      }
    }
    latest = point
  }

  let trace = ''
  let checker = ''
  for (let x = 0; x < top.length; x++) {
    if (top[x] === height) continue
    const end = plot === 'bars' ? height - 1 : bottom[x] + 1
    trace += `M${x} ${top[x]}h1V${end}H${x}Z`
    for (let y = fill[x] + ((fill[x] + x) % 2); y < height - 1; y += 2) {
      checker += `M${x} ${y}h1v1h-1Z`
    }
  }
  return { low, high, latest, count, trace, checker }
}

function Sparkline({ samples, plot = 'line', min = 0, max = 100, width = 165, height = 47, om, ...rest }: SparklineProps) {
  const across = pixels(width, 16)
  const tall = pixels(height, 12)
  const graph = project(samples, plot, min, max, across, tall)
  const { low, high } = graph
  const reading: SparklineReading = {
    samples, plot, min, max, latest: graph.latest?.value, low: low?.value, high: high?.value
  }
  const span = om ? om.window : undefined
  const extrema = om && om.extrema
  const latest = om === false ? false : om?.latest ?? true
  const summary = graph.count
    ? `${graph.count} samples, low ${reading.low}, high ${reading.high}, latest ${reading.latest}`
    : 'No samples'

  return (
    <Frame {...rest} family="Sparkline" reading={reading} data-plot={plot}>
      <div className="tt-Sparkline tt--sparkline" style={{ '--plot': across + 'px' } as CSSProperties}>
        <svg className="tt-Sparkline" width={across} height={tall} role="img" aria-label={summary}
          shapeRendering="crispEdges">
          {graph.checker &&
            <path className="tt-Sparkline" data-part="fill" d={graph.checker} fill="var(--tt-red)" opacity="0.56" />}
          {graph.latest && <>
            <path className="tt-Sparkline" data-part="trace" d={graph.trace} fill={`var(--tt-${colors[plot]})`} />
            <rect className="tt-Sparkline" data-part="point" x={graph.latest.x - 1} y={graph.latest.y - 1}
              width="3" height="3" fill="var(--tt-paper)" />
          </>}
          {extrema && low && high && <>
            <rect className="tt-Sparkline" data-part="low" x={low.x - 1} y={low.y - 1}
              width="3" height="3" fill="var(--tt-pink)" />
            <rect className="tt-Sparkline" data-part="high" x={high.x - 1} y={high.y - 1}
              width="3" height="3" fill="var(--tt-green)" />
          </>}
        </svg>
        {span !== undefined && span !== false && (
          <div className="tt-Sparkline" data-part="window">
            {typeof span === 'function' ? span(reading) : <Label text={`${span}s`} tone="muted" />}
          </div>
        )}
        {extrema && low && high && (
          <div className="tt-Sparkline" data-part="extrema">
            {typeof extrema === 'function' ? extrema(reading) : <>
              <Label text="L" tone="pink" /><Value value={low.value} treatment="plain" />
              <Label text="H" tone="green" /><Value value={high.value} treatment="plain" />
            </>}
          </div>
        )}
        {latest && graph.latest && (
          <div className="tt-Sparkline" data-part="latest">
            {typeof latest === 'function' ? latest(reading)
              : <Value {...(latest === true ? {} : latest)} value={graph.latest.value} />}
          </div>
        )}
      </div>
    </Frame>
  )
}

export default memo(Sparkline)
