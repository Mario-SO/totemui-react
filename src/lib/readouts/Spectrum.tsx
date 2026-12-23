import { memo, type CSSProperties } from 'react'
import type { Curve, Interval, Owned, Part, Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import { fromFraction, pixels, toFraction } from '../internal/range.js'
import Scale, { type ScaleProps } from './Scale.js'

export type SpectrumReading = Readonly<{
  samples: readonly number[]
  min: number
  max: number
  range: Interval
  /** The strongest sample and where it sits in the range. */
  peak?: Readonly<{ value: number; at: number }>
  band?: Interval
  cursor?: number
}>
export type SpectrumOM = {
  /** Levels to hold above the bars, one per sample. */
  peaks?: false | readonly number[]
  /** Graduations along the range. */
  axis?: Part<SpectrumReading, Owned<ScaleProps, 'min' | 'max' | 'orientation' | 'curve'>>
  /** Earlier spectra, newest first, falling away below the bars. */
  waterfall?: false | readonly (readonly number[])[]
}
export type SpectrumProps = RootProps & Regions<SpectrumReading> & {
  /** Levels, evenly spaced across the range. */
  samples: readonly number[]
  min?: number
  max?: number
  /** What the first and last samples stand for, such as frequencies. The sample index by default. */
  range?: Interval
  curve?: Curve
  /** Part of the range to light. The rest dims. */
  band?: Interval
  /** A hairline at one place in the range. */
  cursor?: number
  /** Plot size in whole pixels. The waterfall adds 2 px a row. */
  width?: number
  height?: number
  om?: false | SpectrumOM
}

const heat: readonly Tone[] = ['muted', 'blue', 'paper']
const rowHeight = 2

function Spectrum({
  samples, min = 0, max = 100, range = [0, Math.max(1, samples.length - 1)], curve = 'linear', band, cursor,
  width = 165, height = 47, om, ...rest
}: SpectrumProps) {
  if (!(Number.isFinite(min) && Number.isFinite(max) && min < max && range[0] < range[1])) {
    throw new RangeError('Spectrum requires finite bounds with min < max and an increasing range')
  }
  const across = pixels(width, 16), tall = pixels(height, 12)
  const pitch = Math.max(2, Math.floor(across / Math.max(1, samples.length)))
  const columns = Math.floor(across / pitch)
  const drawn = columns * pitch - 1
  const [start, end] = range
  const sampleAt = (at: number) => (at - start) / (end - start) * (samples.length - 1)
  const pixelAt = (at: number) => Math.round(Math.max(0, Math.min(1, toFraction(at, start, end, curve))) * (drawn - 1))
  // The samples nearest each column. Narrow plots keep the loudest of several.
  const bins = Array.from({ length: columns }, (_, c) => {
    const from = sampleAt(fromFraction(c / columns, start, end, curve))
    const to = sampleAt(fromFraction((c + 1) / columns, start, end, curve))
    const first = Math.round(columns > 1 && samples.length === columns ? c : from)
    return [first, Math.max(first + 1, Math.round(samples.length === columns ? c + 1 : to))] as const
  })

  function levels(source: readonly number[]) {
    return bins.map(([from, to]) => {
      let level = 0
      for (let i = from; i < to && i < source.length; i++) {
        if (Number.isFinite(source[i])) level = Math.max(level, (source[i] - min) / (max - min))
      }
      return Math.min(1, level)
    })
  }

  const top = (level: number) => tall - Math.max(1, Math.round(level * (tall - 2)))
  const lit = band && [pixelAt(band[0]), pixelAt(band[1])]
  let inside = '', outside = '', held = ''
  levels(samples).forEach((level, c) => {
    const x = c * pitch
    const bar = `M${x} ${top(level)}h${pitch - 1}V${tall}h${1 - pitch}Z`
    if (!lit || (x + pitch - 1 > lit[0] && x <= lit[1])) inside += bar
    else outside += bar
  })
  const peaks = om && om.peaks
  if (peaks) levels(peaks).forEach((level, c) => { held += `M${c * pitch} ${Math.max(0, top(level) - 2)}h${pitch - 1}v1h${1 - pitch}Z` })

  const fall = om && om.waterfall || []
  const shades = heat.map(() => '')
  fall.forEach((row, r) => {
    const cells = levels(row).map(level => Math.min(heat.length, Math.floor(level * (heat.length + 1.4))))
    for (let from = 0; from < cells.length;) {
      let to = from + 1
      while (to < cells.length && cells[to] === cells[from]) to++
      // One pixel of ink between rows gives the trace its scan lines.
      if (cells[from]) shades[cells[from] - 1] += `M${from * pitch} ${r * rowHeight}H${to * pitch - 1}v1H${from * pitch}Z`
      from = to
    }
  })

  let loudest = -1
  samples.forEach((n, i) => { if (Number.isFinite(n) && (loudest < 0 || n > samples[loudest])) loudest = i })
  const reading: SpectrumReading = {
    samples, min, max, range, band, cursor,
    peak: loudest < 0 ? undefined
      : { value: samples[loudest], at: start + (end - start) * loudest / Math.max(1, samples.length - 1) }
  }
  const short = (n: number) => String(Number(n.toFixed(2)))
  const summary = reading.peak ? `Spectrum, peak ${short(reading.peak.value)} at ${short(reading.peak.at)}` : 'Spectrum, no samples'
  const deep = tall + (fall.length ? 2 + fall.length * rowHeight : 0)

  return (
    <Frame {...rest} family="Spectrum" reading={reading}>
      <div className="tt-Spectrum tt--spectrum" style={{ '--plot': across + 'px' } as CSSProperties}>
        <svg className="tt-Spectrum" width={across} height={deep} role="img" aria-label={summary} shapeRendering="crispEdges">
          {lit && <rect className="tt-Spectrum" data-part="band" x={lit[0]} width={lit[1] - lit[0] + 1} height={tall} fill="var(--tt-panel)" />}
          <path className="tt-Spectrum" data-part="floor" d={`M0 ${tall - 1}H${drawn}v1H0Z`} fill="var(--tt-line)" />
          {outside && <path className="tt-Spectrum" data-part="outside" d={outside} fill="var(--tt-muted)" />}
          <path className="tt-Spectrum" data-part="bars" d={inside} fill="var(--tt-spectrum, var(--tt-pink))" />
          {held && <path className="tt-Spectrum" data-part="peaks" d={held} fill="var(--tt-paper)" />}
          {fall.length > 0 &&
            <g className="tt-Spectrum" data-part="waterfall" transform={`translate(0 ${tall + 2})`}>
              {shades.map((d, i) => d && <path key={i} className="tt-Spectrum" d={d} fill={`var(--tt-${heat[i]})`} />)}
            </g>}
          {cursor !== undefined && cursor >= start && cursor <= end &&
            <rect className="tt-Spectrum" data-part="cursor" x={pixelAt(cursor)} width="1" height={deep} fill="var(--tt-green)" />}
        </svg>
        {om && renderPart(om.axis, reading, props =>
          <Scale length={drawn} {...props} min={start} max={end} curve={curve} />)}
      </div>
    </Frame>
  )
}

export default memo(Spectrum)
