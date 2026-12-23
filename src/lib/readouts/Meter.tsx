import { memo, type CSSProperties } from 'react'
import type { Orientation, Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import Marker from './Marker.js'
import Scale, { type ScaleProps } from './Scale.js'
import horizontalSegments from '../assets/f38c6027c913cc25.svg'
import verticalSegments from '../assets/4fdff9efa93cf8e1.svg'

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
  om?: false | MeterOM
}

function Meter({
  id, value, min = 0, max = 100, orientation = 'horizontal', fill = 'continuous', om,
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
  const segments = vertical ? verticalSegments : horizontalSegments

  return (
    <Frame {...rest} family="Meter" reading={reading}>
      <div className={cx('tt-Meter meter', vertical && 'vertical')}>
        <meter className="tt-Meter" id={id} min={min} max={max} value={value}
          high={typeof threshold === 'number' ? threshold : undefined}
          aria-label={label ?? (labelledby ? undefined : 'Level')}
          aria-labelledby={labelledby} aria-describedby={describedby}>{value}</meter>
        {typeof peak === 'number' && (
          <div className="tt-Meter gutter" aria-hidden="true">
            <div className="tt-Meter" data-part="peak"
              style={{ '--pos': `${Math.round(180 * fractionOf(peak))}px` } as CSSProperties}>
              <Marker shape="peak" />
            </div>
          </div>
        )}
        <span className="tt-Meter rail" aria-hidden="true">
          <span className="tt-Meter" data-part="track"
            style={{ maskImage: fill === 'segmented' ? `url("${segments}")` : 'none' }}>
            <span className="tt-Meter" data-part="level"
              style={{ '--length': `${Math.round(181 * fraction)}px` } as CSSProperties} />
          </span>
          {typeof threshold === 'number' && (
            <span className="tt-Meter" data-part="threshold"
              style={{ '--pos': `${Math.round(180 * fractionOf(threshold))}px` } as CSSProperties} />
          )}
        </span>
        {renderPart(scale, reading, props =>
          <Scale {...props} min={min} max={max} orientation={orientation}
            om={props.om === false ? false : { labels: false, ...props.om }} />)}
      </div>
    </Frame>
  )
}

export default memo(Meter)
