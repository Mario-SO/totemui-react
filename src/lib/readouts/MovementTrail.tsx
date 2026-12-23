import { memo, type CSSProperties } from 'react'
import type { AxisRange, Owned, Part, Point, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import { padRange, pixelPath, plotSize, project } from '../internal/position.js'
import { pixels } from '../internal/range.js'
import Grid, { type GridProps } from './Grid.js'
import Marker, { type MarkerProps } from './Marker.js'

export type MovementTrailReading = Readonly<{
  points: readonly Point[]
  path: 'fading' | 'solid'
  xRange: AxisRange
  yRange: AxisRange
  previous: Point | undefined
  latest: Point | undefined
}>
type Backdrop = Owned<GridProps, 'display' | 'point' | 'previous' | 'trail' | 'xRange' | 'yRange' | 'size'>
export type MovementTrailOM = {
  grid?: Part<MovementTrailReading, Backdrop>
  points?: boolean
  previous?: Part<MovementTrailReading, Owned<MarkerProps, 'shape'>>
}
export type MovementTrailProps = RootProps & Regions<MovementTrailReading> & {
  points: readonly Point[]
  path?: MovementTrailReading['path']
  xRange?: AxisRange
  yRange?: AxisRange
  /** Side of the square plot in whole pixels. */
  size?: number
  om?: false | MovementTrailOM
}

// Interpolate the authored segment opacities independently of the linear sample fade.
const ramp = [0.16, 0.19, 0.23, 0.27, 0.32, 0.36, 0.41, 0.46, 0.52,
  0.57, 0.63, 0.69, 0.75, 0.81, 0.87, 0.93, 1]
function opacity(fraction: number) {
  const position = fraction * (ramp.length - 1)
  const index = Math.floor(position)
  return ramp[index] + (ramp[Math.ceil(position)] - ramp[index]) * (position - index)
}

function MovementTrail({
  points, path = 'fading', xRange = padRange, yRange = padRange, size = plotSize, om, ...rest
}: MovementTrailProps) {
  const reading: MovementTrailReading = {
    points, path, xRange, yRange, previous: points.at(-2), latest: points.at(-1)
  }
  const side = pixels(size, 32)
  const grid = om && om.grid
  const showPoints = om === false ? false : om?.points ?? true
  const previous = om === false ? false : om?.previous ?? true
  const projected = points.map(point => project(point, xRange, yRange, side))
  const prior = projected.at(-2)
  const latest = projected.at(-1)
  const segments = projected.slice(0, -1).map((start, i, starts) => ({
    start,
    d: pixelPath([start, projected[i + 1]]),
    fraction: path === 'solid' || starts.length === 1 ? 1 : i / (starts.length - 1)
  }))
  const summary = reading.latest
    ? `Movement trail, ${points.length} samples, latest X ${reading.latest.x}, Y ${reading.latest.y}`
    : 'Movement trail, no samples'

  return (
    <Frame {...rest} family="MovementTrail" reading={reading} data-path={path}>
      <div className="tt-MovementTrail tt--trail" style={{ '--plot': side + 'px' } as CSSProperties}>
        {grid &&
          <div className="tt-MovementTrail" data-part="grid">
            {renderPart(grid, reading, backdrop =>
              <Grid {...backdrop} size={side} display="grid" xRange={xRange} yRange={yRange}
                point={undefined} previous={undefined} trail={undefined}
                om={backdrop.om === false ? false : { center: false, ...backdrop.om }} />)}
          </div>}
        <svg className="tt-MovementTrail" width={side} height={side} role="img" aria-label={summary}
          shapeRendering="crispEdges">
          <g className="tt-MovementTrail" data-part="trace"
            fill={path === 'solid' ? 'var(--tt-blue)' : 'var(--tt-green)'}>
            {segments.map(({ d, fraction }, i) =>
              <path key={i} className="tt-MovementTrail" d={d}
                style={{ filter: fraction < 1 ? `opacity(${opacity(fraction)})` : undefined }} />)}
          </g>
          {showPoints && segments.length > 0 &&
            <g className="tt-MovementTrail" data-part="points" fill="var(--tt-paper)">
              {segments.map(({ start, fraction }, i) =>
                <rect key={i} className="tt-MovementTrail" x={start.x - 1} y={start.y - 1} width="3" height="3"
                  style={{ filter: fraction < 1 ? `opacity(${0.2 + 0.8 * fraction})` : undefined }} />)}
            </g>}
        </svg>
        {previous && prior &&
          <div className="tt-MovementTrail tt--marker" data-part="previous"
            style={{ left: `${prior.x}px`, top: `${prior.y}px` }}>
            {renderPart(previous, reading, props => <Marker {...props} shape="outline" />)}
          </div>}
        {latest &&
          <div className="tt-MovementTrail tt--marker" data-part="latest"
            style={{ left: `${latest.x}px`, top: `${latest.y}px` }}>
            <Marker shape="square" />
          </div>}
      </div>
    </Frame>
  )
}

export default memo(MovementTrail)
