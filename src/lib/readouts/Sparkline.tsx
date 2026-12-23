import { memo, type CSSProperties } from 'react'
import type { Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { pixels } from '../internal/range.js'
import { project } from '../internal/trace.js'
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
