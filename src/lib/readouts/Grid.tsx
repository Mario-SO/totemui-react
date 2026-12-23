import { memo, type CSSProperties } from 'react'
import type { AxisRange, Point, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { pixelPath, plotSize, project } from '../internal/position.js'
import { pixels } from '../internal/range.js'
import Label from './Label.js'
import Marker from './Marker.js'
import Value from './Value.js'

type System = 'cartesian' | 'polar'
type Display = 'grid' | 'coordinates' | 'both'
type Quadrants = Partial<Record<'upperLeft' | 'upperRight' | 'lowerLeft' | 'lowerRight', string>>
export type GridReading = Readonly<{
  display: Display
  system: System
  xRange: AxisRange
  yRange: AxisRange
  point?: Point
  previous?: Point
  trail?: readonly Point[]
  radius?: number
  angle?: number
  travel?: number
}>
export type GridOM = {
  axes?: boolean
  center?: boolean
  divisions?: boolean
  quadrants?: boolean | Quadrants
  point?: boolean
  previous?: boolean
  distance?: boolean | 'radius' | 'travel'
  trail?: boolean
  system?: boolean
}
export type GridProps = RootProps & Regions<GridReading> & {
  system?: System
  xRange?: AxisRange
  yRange?: AxisRange
  previous?: Point
  trail?: readonly Point[]
  /** Side of the square plot in whole pixels. */
  size?: number
  om?: false | GridOM
} & ({ display?: 'grid'; point?: Point } | { display: 'coordinates' | 'both'; point: Point })

const bounds = { min: -16, max: 16 }
function polar({ x, y }: Point) {
  return { radius: Math.hypot(x, y), angle: Math.atan2(y, x) * 180 / Math.PI }
}

function format(value: number) {
  const rounded = Number(value.toFixed(2))
  return (rounded < 0 ? '-' : '') + String(Math.abs(rounded)).padStart(2, '0')
}

// Two pixels on, two off. Leave room for the previous-position outline.
function travelPath(pixels: readonly Point[], sampled: boolean) {
  if (sampled) return pixelPath(pixels, step => step % 4 < 2)
  const [a, b] = pixels
  const length = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
  return pixelPath(pixels, step => step >= 8 && step < length - 2 && step % 4 < 2)
}

// Dotted lines at each eighth, leaving the axes to the center. Dots fall on every fourth pixel.
function divisionPath(size: number) {
  let path = ''
  for (const eighth of [1, 2, 3, 5, 6, 7]) {
    const at = Math.round(eighth * size / 8) + 0.5
    path += `M${at} 4V${size - 3}M4 ${at}H${size - 3}`
  }
  return path
}

const rings = [57, 38.5, 19.5]

function Grid({
  display = 'grid', system = 'cartesian', xRange = bounds, yRange = bounds,
  point, previous, trail, size = plotSize, om = {}, ...rest
}: GridProps) {
  const side = pixels(size, 32)
  const radial = system === 'polar'
  const reading: GridReading = {
    system, display, xRange, yRange, point, previous, trail,
    ...point && polar(point),
    travel: point && previous ? Math.hypot(point.x - previous.x, point.y - previous.y) : undefined
  }
  const quadrants = om && om.quadrants
  const names: Quadrants = typeof quadrants === 'object' ? quadrants : {}
  const distance = om && om.distance
  const measurement = distance === 'radius' ? reading.radius : reading.travel
  const samples = om && om.trail !== false
    ? trail ?? (om.trail && previous && point ? [previous, point] : [])
    : []
  const description = [
    system + ' grid',
    om && om.point && point && 'X ' + point.x + ', Y ' + point.y,
    om && om.previous && previous && 'previous X ' + previous.x + ', Y ' + previous.y,
    samples.length && samples.length + ' trail samples'
  ].filter(Boolean).join(', ')

  function position(p: Point) {
    return project(p, xRange, yRange, side)
  }

  const travel = display === 'coordinates' || samples.length < 2 ? ''
    : travelPath(samples.map(position), !!trail)

  function mark(p: Point, part: 'point' | 'previous') {
    const pos = position(p)
    return (
      <div className="tt-Grid tt--mark" data-part={part} style={{ left: `${pos.x}px`, top: `${pos.y}px` }}>
        <Marker shape={part === 'point' ? 'square' : 'outline'} />
      </div>
    )
  }

  function pair(p: Point, prior = false) {
    const values = radial ? polar(p) : null
    return (
      <div className="tt-Grid tt--pair" data-part={prior ? 'previous-coordinates' : 'coordinates'}>
        {prior && <Label tone="muted" text="PREV" />}
        <div className="tt-Grid tt--axis">
          <Label tone="muted" text={radial ? 'R' : 'X'} />
          <Value treatment="plain" value={format(values?.radius ?? p.x)} />
        </div>
        <div className="tt-Grid tt--axis">
          <Label tone="muted" text={radial ? 'A' : 'Y'} />
          <Value treatment="plain" value={format(values?.angle ?? p.y)} om={radial && { unit: '°' }} />
        </div>
      </div>
    )
  }

  return (
    <Frame {...rest} family="Grid" reading={reading}>
      <div className="tt-Grid tt--grid" data-display={display} data-system={system}
        style={{ '--plot': side + 'px' } as CSSProperties}>
        {display !== 'coordinates' &&
          <div className="tt-Grid" data-part="plot" role="img" aria-label={description}>
            {!radial && <div className="tt-Grid" data-part="perimeter" />}
            {om && om.divisions !== false &&
              <svg className="tt-Grid" data-part="divisions" width={side} height={side} aria-hidden="true" fill="none">
                {radial
                  ? rings.map(radius => <circle key={radius} cx={side / 2} cy={side / 2}
                    r={Math.round(radius * side / plotSize * 2) / 2 - 0.5} stroke="var(--tt-muted)" />)
                  : <path d={divisionPath(side)} stroke="var(--tt-line)" strokeDasharray="1 3" shapeRendering="crispEdges" />}
              </svg>}
            {om && om.axes !== false && <div className="tt-Grid" data-part="axes" />}
            {om && om.center !== false &&
              <div className="tt-Grid tt--mark" data-part="center"><Marker shape="plus" /></div>}
            {quadrants &&
              <div className="tt-Grid" data-part="quadrants">
                <Label tone="pink" text={names.upperLeft ?? '02'} />
                <Label tone="blue" text={names.upperRight ?? '01'} />
                <Label tone="red" text={names.lowerLeft ?? '03'} />
                <Label tone="green" text={names.lowerRight ?? '04'} />
              </div>}
            {travel &&
              <svg className="tt-Grid" data-part="trail" width={side} height={side} aria-hidden="true">
                <path className="tt-Grid" fill="var(--tt-green)" d={travel} />
              </svg>}
            {om && om.previous && previous && mark(previous, 'previous')}
            {om && om.point && point && mark(point, 'point')}
          </div>}
        {display !== 'grid' && point &&
          <div className="tt-Grid tt--readings">
            {display === 'both' && om && om.system &&
              <div className="tt-Grid" data-part="system">
                <Label tone={radial ? 'green' : 'blue'} text={system.toUpperCase()} />
              </div>}
            {pair(point)}
            {om && om.previous && previous && pair(previous, true)}
            {distance && measurement !== undefined &&
              <div className="tt-Grid" data-part="distance">
                <Label text={distance === 'radius' ? 'RADIUS' : 'MOVED'} tone="muted" />
                <Value treatment="plain" value={format(measurement)} />
              </div>}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(Grid)
