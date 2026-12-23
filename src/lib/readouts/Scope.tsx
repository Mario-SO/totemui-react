import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Point, Region, Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { padRange, plotSize, project } from '../internal/position.js'
import { pixels } from '../internal/range.js'
import { usePrefersReducedMotion } from '../internal/state.js'
import Blip, { type BlipKind } from './Blip.js'
import Grid, { type GridProps } from './Grid.js'

export type ScopeBlip = Readonly<{
  id: string
  point: Point
  kind: BlipKind
  tone?: Tone
  tag?: string
  /** Accessible name when the blip can be selected. The tag or id by default. */
  label?: string
}>
export type ScopeReading = Readonly<{
  blips: readonly ScopeBlip[]
  sweep: 'scanning' | 'still' | 'off'
  angle: number
  selected?: string
}>
/** Place overlay content with the same projection the blips use. */
export type ScopePlot = Readonly<{ size: number; project: (point: Point) => Point }>
export type ScopeOM = {
  /** The rings behind the blips. Pass Grid props to change the plot. */
  rangeGrid?: boolean | Pick<GridProps, 'system' | 'previous' | 'trail' | 'om'> & { point?: Point }
  tags?: boolean
  caption?: boolean | Region<ScopeReading>
}
export type ScopeProps = RootProps & Regions<ScopeReading> & {
  blips: readonly ScopeBlip[]
  sweep?: ScopeReading['sweep']
  /** Clockwise degrees from twelve o'clock. Supplying an angle stops the clock. */
  angle?: number
  /** Side of the square plot in whole pixels. Points still run from -64 to 64. */
  size?: number
  /** The id of the selected blip. */
  selected?: string
  /** Supply this to make every blip a button. */
  onSelectedChange?: (id: string) => void
  /** Draw vectors, zones or callouts in plot pixels. It sits under the blips and ignores the pointer. */
  overlay?: (plot: ScopePlot) => ReactNode
  om?: false | ScopeOM
}

/** Bresenham from the center out to the rim. */
function radial(angle: number, side: number, visit: (x: number, y: number) => void) {
  const center = side / 2, reach = side * 0.42
  const a = angle * Math.PI / 180
  let x = Math.floor(center), y = x
  const tx = Math.round(center + Math.sin(a) * reach), ty = Math.round(center - Math.cos(a) * reach)
  const dx = Math.abs(tx - x), dy = Math.abs(ty - y)
  const sx = x < tx ? 1 : -1, sy = y < ty ? 1 : -1
  let error = dx - dy
  for (;;) {
    visit(x, y)
    if (x === tx && y === ty) break
    const twice = 2 * error
    if (twice > -dy) { error -= dy; x += sx }
    if (twice < dx) { error += dx; y += sy }
  }
}

/** Seven radials behind the sweep, a 32nd of a turn apart, inked only on the pixel checkerboard. */
function trailPath(angle: number, side: number) {
  let path = ''
  for (let t = 1; t < 8; t++) {
    radial(angle - t * 360 / 32, side, (x, y) => { if ((x + y) % 2 === 0) path += `M${x} ${y}h1v1h-1Z` })
  }
  return path
}

/** The sweep in 2 px blocks. */
function sweepPath(angle: number, side: number) {
  let path = ''
  radial(angle, side / 2, (x, y) => { path += `M${2 * x} ${2 * y}h2v2h-2Z` })
  return path
}

function Scope({ blips, sweep = 'scanning', angle, size = plotSize, selected, onSelectedChange, overlay, om = {}, ...rest }: ScopeProps) {
  const side = pixels(size, 48)
  const plot = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState(0)
  const reducedMotion = usePrefersReducedMotion()
  const reading: ScopeReading = {
    blips, sweep, selected, angle: angle ?? (sweep === 'still' ? 45 : phase)
  }
  const caption = om && om.caption
  const rings = om ? om.rangeGrid ?? true : false
  const place = (point: Point) => project(point, padRange, padRange, side)
  const description = [sweep === 'off' ? 'scope' : sweep + ' scope', ...blips.map(({ tag, kind, point }) =>
    [om && om.tags && tag, kind, 'X ' + point.x, 'Y ' + point.y].filter(Boolean).join(' ')
  )].join(', ')
  const running = sweep === 'scanning' && angle === undefined && !reducedMotion

  useEffect(() => {
    if (!running || !plot.current) return
    let visible = false
    let clock: number | undefined
    function update() {
      window.clearInterval(clock)
      if (visible && !document.hidden) {
        clock = window.setInterval(() => setPhase(phase => (phase + 4) % 360), 1000 / 15)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    observer.observe(plot.current)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(clock)
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [running])

  return (
    <Frame {...rest} family="Scope" reading={reading}>
      <div ref={plot} className="tt-Scope" data-part="plot" role={onSelectedChange ? 'group' : 'img'}
        aria-label={description} style={{ '--plot': side + 'px' } as CSSProperties}>
        {rings !== false &&
          <Grid system="polar" {...rings === true ? {} : rings} size={side} xRange={padRange} yRange={padRange}
            om={typeof rings === 'object' && rings.om !== undefined ? rings.om : { center: false }} />}
        {sweep !== 'off' &&
          <svg className="tt-Scope" width={side} height={side} aria-hidden="true" shapeRendering="crispEdges">
            <path className="tt-Scope" data-part="trail" fill="var(--tt-line)" d={trailPath(reading.angle, side)} />
            <path className="tt-Scope" data-part="sweep" fill="var(--tt-green)" d={sweepPath(reading.angle, side)} />
          </svg>}
        {overlay && <div className="tt-Scope" data-part="overlay">{overlay({ size: side, project: place })}</div>}
        {blips.map(blip => {
          const pos = place(blip.point)
          const target = <Blip kind={blip.kind} tone={blip.tone} above={({ tone }) =>
            om && om.tags && blip.tag !== undefined &&
              <span className={cx('tt-Scope', pos.x > side / 2 && 'tt--left')} data-part="tag"
                style={{
                  background: `var(--tt-${tone})`,
                  top: `${Math.max(-pos.y + 1, Math.min(-8, side - 16 - pos.y))}px`
                }}>{blip.tag}</span>} />
          return (
            <div key={blip.id} className="tt-Scope" data-part="blip"
              style={{ left: `${pos.x}px`, top: `${pos.y}px` }}>
              {onSelectedChange
                ? <button type="button" className="tt-Scope" aria-pressed={blip.id === selected}
                    aria-label={'Select ' + (blip.label ?? blip.tag ?? blip.id)}
                    onClick={() => onSelectedChange(blip.id)}>{target}</button>
                : target}
            </div>
          )
        })}
        {caption &&
          <div className="tt-Scope" data-part="caption">
            {typeof caption === 'function' ? caption(reading) : 'SCOPE'}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(Scope)
