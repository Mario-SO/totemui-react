import { memo, type CSSProperties } from 'react'
import type { Curve, Orientation, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { fromFraction, pixels, toFraction } from '../internal/range.js'

export type ScaleReading = Readonly<{
  min: number
  max: number
  orientation: Orientation
  ticks: readonly number[]
}>
export type ScaleOM = { limits?: boolean; labels?: boolean; divisions?: boolean }
export type ScaleProps = RootProps & Regions<ScaleReading> & {
  min?: number
  max?: number
  orientation?: Orientation
  ticks?: readonly number[]
  /** Spacing of the values. Log scales tick every power of ten. */
  curve?: Curve
  /** Travel in whole pixels. */
  length?: number
  format?: (value: number) => string
  om?: false | ScaleOM
}

// Half-pixel divisions snap away from the center to keep the scale symmetric.
function division(a: number, b: number, center: number) {
  const midpoint = (a + b) / 2
  return midpoint < center ? Math.floor(midpoint) : Math.ceil(midpoint)
}

function at(pos: number) {
  return { '--pos': `${pos}px` } as CSSProperties
}

const quarters = [0, 0.25, 0.5, 0.75, 1]

function automatic(min: number, max: number, curve: Curve) {
  if (curve === 'linear') return quarters.map(fraction => fromFraction(fraction, min, max))
  const values = [min]
  for (let decade = 10 ** Math.ceil(Math.log10(min) - 1e-9); decade < max; decade *= 10) {
    // Leave room for the numbers at each end.
    const place = toFraction(decade, min, max, curve)
    if (place > 0.12 && place < 0.88) values.push(Number(decade.toPrecision(12)))
  }
  return [...values, max]
}

function Scale({
  min = 0, max = 100, orientation = 'horizontal', ticks, curve = 'linear', length = 181, format = String, om, ...rest
}: ScaleProps) {
  const vertical = orientation === 'vertical'
  const limits = om !== false && om?.limits !== false
  const labels = om !== false && om?.labels !== false
  const values = ticks
    ? [...new Set(ticks)].filter(value => value >= min && value <= max).sort((a, b) => a - b)
    : automatic(min, max, curve)
  const reading: ScaleReading = { min, max, orientation, ticks: values }
  const travel = pixels(length, 24) - 1
  const positions = values.map(value => Math.round(travel * toFraction(value, min, max, curve)))

  return (
    <Frame {...rest} family="Scale" reading={reading}>
      <span className={cx('tt-Scale tt--scale', vertical && 'tt--vertical')} style={{ '--rail': travel + 1 + 'px' } as CSSProperties}>
        <span className="tt-Scale" data-part="ticks" aria-hidden="true">
          {positions.map((pos, i) => <span key={i} className="tt-Scale tt--tick" style={at(pos)} />)}
          {om && om.divisions && positions.slice(1).map((pos, i) =>
            <span key={i} className="tt-Scale tt--tick tt--minor" data-part="division"
              style={at(division(positions[i], pos, travel / 2))} />)}
        </span>
        {(limits || labels) && (
          <span className="tt-Scale tt--numbers">
            {values.map((value, i) => {
              const limit = value === min || value === max
              return (limit ? limits : labels) && (
                <span key={i} data-part={limit ? 'limit' : 'label'} style={at(positions[i])}
                  className={cx('tt-Scale', value === min && 'tt--start', value === max && 'tt--end',
                    positions[i] === Math.round(travel / 2) && 'tt--middle')}>{format(value)}</span>
              )
            })}
          </span>
        )}
      </span>
    </Frame>
  )
}

export default memo(Scale)
