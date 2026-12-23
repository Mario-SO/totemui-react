import { memo, type CSSProperties } from 'react'
import type { Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { pixels } from '../internal/range.js'
import { durationText } from '../internal/timeline.js'
import Time from './Time.js'

/** Elapsed time and visible span are in seconds. */
export type TimeAxisReading = Readonly<{
  elapsed: number
  span: number
  ticks: 'none' | 'major'
}>
export type TimeAxisOM = { clock?: Part<TimeAxisReading, Date> }
export type TimeAxisProps = RootProps & Regions<TimeAxisReading> & {
  elapsed: number
  span: number
  ticks?: TimeAxisReading['ticks']
  /** Width in whole pixels. */
  length?: number
  om?: false | TimeAxisOM
}

function TimeAxis({ elapsed, span, ticks = 'none', length = 180, om, ...rest }: TimeAxisProps) {
  const reading: TimeAxisReading = { elapsed, span, ticks }
  const travel = pixels(length, 100)
  const clock = om && om.clock

  return (
    <Frame {...rest} family="TimeAxis" reading={reading} data-ticks={ticks}>
      <div className="tt-TimeAxis tt--axis" style={{ '--rail': travel + 'px' } as CSSProperties}>
        <span className="tt-TimeAxis" data-part="elapsed">{durationText(elapsed)}</span>
        {clock &&
          <div className="tt-TimeAxis" data-part="clock">
            {typeof clock === 'function' ? clock(reading)
              : <Time format="clock" value={clock} style={{ color: 'inherit' }} />}
          </div>}
        <span className="tt-TimeAxis" data-part="span">{`${span}s`}</span>
        <div className="tt-TimeAxis" data-part="baseline" aria-hidden="true">
          {ticks === 'major' && [0, 1, 2, 3, 4].map(i =>
            <span key={i} className="tt-TimeAxis" data-part="tick" style={{ left: `${Math.floor(i * (travel - 1) / 4)}px` }} />)}
        </div>
      </div>
    </Frame>
  )
}

export default memo(TimeAxis)
