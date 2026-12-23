import { memo } from 'react'
import type { Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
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
  om?: false | TimeAxisOM
}

function TimeAxis({ elapsed, span, ticks = 'none', om, ...rest }: TimeAxisProps) {
  const reading: TimeAxisReading = { elapsed, span, ticks }
  const clock = om && om.clock

  return (
    <Frame {...rest} family="TimeAxis" reading={reading} data-ticks={ticks}>
      <div className="tt-TimeAxis axis">
        <span className="tt-TimeAxis" data-part="elapsed">{durationText(elapsed)}</span>
        {clock &&
          <div className="tt-TimeAxis" data-part="clock">
            {typeof clock === 'function' ? clock(reading)
              : <Time format="clock" value={clock} style={{ color: 'inherit' }} />}
          </div>}
        <span className="tt-TimeAxis" data-part="span">{`${span}s`}</span>
        <div className="tt-TimeAxis" data-part="baseline" aria-hidden="true">
          {ticks === 'major' && [0, 44, 89, 134, 179].map(x =>
            <span key={x} className="tt-TimeAxis" data-part="tick" style={{ left: `${x}px` }} />)}
        </div>
      </div>
    </Frame>
  )
}

export default memo(TimeAxis)
