import { memo, useMemo } from 'react'
import type { Interval, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { pixels } from '../internal/range.js'
import { durationText } from '../internal/timeline.js'

export type WaveformReading = Readonly<{ duration: number; position?: number; selection?: Interval; peak: number }>
export type WaveformProps = RootProps & Regions<WaveformReading> & {
  /** Amplitudes from -1 to 1, such as an audio buffer's channel. */
  samples: ArrayLike<number>
  /** Seconds the samples cover. 1 by default. */
  duration?: number
  /** Seconds already played. That part lights up. */
  position?: number
  /** Seconds to light. The rest dims. */
  selection?: Interval
  /** Plot size in whole pixels. */
  width?: number
  height?: number
  /** Width of each bar, with a 1 px gap. 0 joins them. */
  bar?: number
}

function Waveform({ samples, duration = 1, position, selection, width = 240, height = 48, bar = 1, ...rest }: WaveformProps) {
  if (!(duration > 0 && Number.isFinite(duration))) throw new RangeError('Waveform requires a positive duration')
  const across = pixels(width, 16), tall = pixels(height, 9)
  const size = Math.max(0, Math.round(bar))
  const pitch = size + 1
  const ink = size || 1
  const step = size ? pitch : 1

  // Keep the highest and lowest sample under each bar, so no spike disappears.
  const { bars, peak } = useMemo(() => {
    const middle = Math.floor(tall / 2)
    let peak = 0
    const bars = Array.from({ length: Math.floor(across / step) }, (_, i) => {
      const count = Math.floor(across / step)
      const from = Math.floor(i * samples.length / count)
      const to = Math.max(from + 1, Math.floor((i + 1) * samples.length / count))
      let low = 0, high = 0
      for (let j = from; j < to && j < samples.length; j++) {
        if (samples[j] > high) high = samples[j]
        if (samples[j] < low) low = samples[j]
      }
      peak = Math.max(peak, high, -low)
      const top = middle - Math.round(Math.min(1, high) * middle)
      const bottom = middle + 1 + Math.round(Math.min(1, -low) * (tall - middle - 1))
      return `M${i * step} ${top}h${ink}V${bottom}h${-ink}Z`
    })
    return { bars, peak }
  }, [samples, across, tall, step, ink])

  const place = (time: number) => Math.round(Math.max(0, Math.min(1, time / duration)) * (across - 1))
  const [start, end] = selection ? [place(selection[0]), place(selection[1])] : [0, across]
  const head = position === undefined ? undefined : place(position)
  const paths = { dim: '', rest: '', played: '' }
  bars.forEach((d, i) => {
    const x = i * step
    paths[x < start || x > end ? 'dim' : head !== undefined && x <= head ? 'played' : 'rest'] += d
  })
  const reading: WaveformReading = { duration, position, selection, peak }
  const summary = `Waveform, ${durationText(duration)}` + (position === undefined ? '' : `, at ${durationText(position)}`)

  return (
    <Frame {...rest} family="Waveform" reading={reading}>
      <svg className="tt-Waveform" width={across} height={tall} role="img" aria-label={summary} shapeRendering="crispEdges">
        {selection && <rect className="tt-Waveform" data-part="selection" x={start} width={Math.max(1, end - start + 1)} height={tall} />}
        {paths.dim && <path className="tt-Waveform" data-part="dim" d={paths.dim} />}
        {paths.rest && <path className="tt-Waveform" data-part="rest" d={paths.rest} />}
        {paths.played && <path className="tt-Waveform" data-part="played" d={paths.played} />}
        {head !== undefined && <rect className="tt-Waveform" data-part="playhead" x={head} width="1" height={tall} />}
      </svg>
    </Frame>
  )
}

export default memo(Waveform)
