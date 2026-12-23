import { memo, Fragment, type CSSProperties } from 'react'
import type { Orientation, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import left from '../assets/a9f624c70e84e4c2.svg'
import middle from '../assets/6e0fc4d56c47485c.svg'
import right from '../assets/2c148a208b12d83f.svg'
import top from '../assets/7462de4955cab428.svg'
import upper from '../assets/1eacab8d6ef3fd2c.svg'
import lower from '../assets/3d4388f042218be6.svg'
import bottom from '../assets/040bf5823211d951.svg'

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
  format?: (value: number) => string
  om?: false | ScaleOM
}

// Half-pixel divisions snap away from the center to keep the scale symmetric.
function division(a: number, b: number) {
  const midpoint = (a + b) / 2
  return midpoint < 90 ? Math.floor(midpoint) : Math.ceil(midpoint)
}

function at(pos: number) {
  return { '--pos': `${pos}px` } as CSSProperties
}

function Scale({
  min = 0, max = 100, orientation = 'horizontal', ticks, format = String, om, ...rest
}: ScaleProps) {
  const vertical = orientation === 'vertical'
  const limits = om !== false && om?.limits !== false
  const labels = om !== false && om?.labels !== false
  const values = ticks
    ? [...new Set(ticks)].filter(value => value >= min && value <= max).sort((a, b) => a - b)
    : [min, min + (max - min) / 4, min + (max - min) / 2, min + 3 * (max - min) / 4, max]
  const reading: ScaleReading = { min, max, orientation, ticks: values }
  const positions = values.map(value => Math.round(180 * ((value - min) / (max - min))))

  return (
    <Frame {...rest} family="Scale" reading={reading}>
      <span className={cx('tt-Scale scale', vertical && 'vertical')}>
        <span className="tt-Scale" data-part="ticks" aria-hidden="true">
          {!ticks && (vertical ? <>
            <img className="tt-Scale" src={top} alt="" style={{ top: 0 }} />
            <img className="tt-Scale" src={upper} alt="" style={{ top: 23 }} />
            <img className="tt-Scale" src={lower} alt="" style={{ top: 113 }} />
            <img className="tt-Scale" src={bottom} alt="" style={{ top: 158 }} />
          </> : <>
            <img className="tt-Scale" src={left} alt="" style={{ left: 0 }} />
            <img className="tt-Scale" src={middle} alt="" style={{ left: 66 }} />
            <img className="tt-Scale" src={right} alt="" style={{ left: 156 }} />
          </>)}
          {positions.map((pos, i) => (
            <Fragment key={i}>
              {(ticks || (vertical ? pos === 90 : pos === 45 || pos === 135)) &&
                <span className="tt-Scale tick" style={at(pos)} />}
              {om && om.divisions && i > 0 &&
                <span className="tt-Scale tick minor" data-part="division" style={at(division(positions[i - 1], pos))} />}
            </Fragment>
          ))}
        </span>
        {(limits || labels) && (
          <span className="tt-Scale numbers">
            {values.map((value, i) => {
              const limit = value === min || value === max
              return (limit ? limits : labels) && (
                <span key={i} data-part={limit ? 'limit' : 'label'} style={at(positions[i])}
                  className={cx('tt-Scale', value === min && 'start', value === max && 'end',
                    positions[i] === 90 && 'middle')}>{format(value)}</span>
              )
            })}
          </span>
        )}
      </span>
    </Frame>
  )
}

export default memo(Scale)
