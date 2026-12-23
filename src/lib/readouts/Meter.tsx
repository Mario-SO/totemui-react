import { memo, type CSSProperties } from 'react'
import type { Orientation, Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import { pixels } from '../internal/range.js'
import Marker from './Marker.js'
import Scale, { type ScaleProps } from './Scale.js'

export type MeterReading = Readonly<{
  min: number
  max: number
  value: number
  fraction: number
  orientation: Orientation
  fill: 'continuous' | 'segmented'
}>
export type MeterOM = {
  peak?: number | false
  threshold?: number | false
  scale?: Part<MeterReading, Owned<ScaleProps, 'min' | 'max' | 'orientation'>>
}
export type MeterProps = RootProps & Regions<MeterReading> & {
  value: number
  min?: number
  max?: number
  orientation?: Orientation
  fill?: MeterReading['fill']
  /** Travel in whole pixels. */
  length?: number
  om?: false | MeterOM
}

function Meter({
  id, value, min = 0, max = 100, orientation = 'horizontal', fill = 'continuous', length = 181, om,
  'aria-label': label, 'aria-labelledby': labelledby, 'aria-describedby': describedby, ...rest
}: MeterProps) {
  function fractionOf(n: number) {
    return Math.max(0, Math.min(1, (n - min) / (max - min)))
  }

  const vertical = orientation === 'vertical'
  const fraction = fractionOf(value)
  const reading: MeterReading = { min, max, value, fraction, orientation, fill }
  const peak = om && om.peak
  const threshold = om && om.threshold
  const scale = om === false ? false : om?.scale ?? true
  const travel = pixels(length, 24)

  return (
    <Frame {...rest} family="Meter" reading={reading}>
      <div className={cx('tt-Meter tt--meter', vertical && 'tt--vertical')} style={{ '--rail': travel + 'px' } as CSSProperties}>
        <meter className="tt-Meter" id={id} min={min} max={max} value={value}
          high={typeof threshold === 'number' ? threshold : undefined}
          aria-label={label ?? (labelledby ? undefined : 'Level')}
          aria-labelledby={labelledby} aria-describedby={describedby}>{value}</meter>
        {typeof peak === 'number' && (
          <div className="tt-Meter tt--gutter" aria-hidden="true">
            <div className="tt-Meter" data-part="peak"
              style={{ '--pos': `${Math.round((travel - 1) * fractionOf(peak))}px` } as CSSProperties}>
              <Marker shape="peak" />
            </div>
          </div>
        )}
        <span className="tt-Meter tt--rail" aria-hidden="true">
          <span className={cx('tt-Meter', fill === 'segmented' && 'tt--segmented')} data-part="track">
            <span className="tt-Meter" data-part="level"
              style={{ '--length': `${Math.round(travel * fraction)}px` } as CSSProperties} />
          </span>
          {typeof threshold === 'number' && (
            <span className="tt-Meter" data-part="threshold"
              style={{ '--pos': `${Math.round((travel - 1) * fractionOf(threshold))}px` } as CSSProperties} />
          )}
        </span>
        {renderPart(scale, reading, props =>
          <Scale length={travel} {...props} min={min} max={max} orientation={orientation}
            om={props.om === false ? false : { labels: false, ...props.om }} />)}
      </div>
    </Frame>
  )
}

export default memo(Meter)
