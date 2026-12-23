import { memo, useEffect, useRef, useState } from 'react'
import type { Point, Region, Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { padRange, project } from '../internal/position.js'
import { usePrefersReducedMotion } from '../internal/state.js'
import scanning from '../assets/f7cd47ac11d15fe4.svg'
import still from '../assets/277ffd8bf87b4f91.svg'
import Blip, { type BlipKind } from './Blip.js'
import Grid from './Grid.js'

export type ScopeBlip = Readonly<{
  id: string
  point: Point
  kind: BlipKind
  tone?: Tone
  tag?: string
}>
export type ScopeReading = Readonly<{
  blips: readonly ScopeBlip[]
  sweep: 'scanning' | 'still'
  angle: number
}>
export type ScopeOM = {
  rangeGrid?: boolean
  tags?: boolean
  caption?: boolean | Region<ScopeReading>
}
export type ScopeProps = RootProps & Regions<ScopeReading> & {
  blips: readonly ScopeBlip[]
  sweep?: ScopeReading['sweep']
  /** Clockwise degrees from twelve o'clock. Supplying an angle stops the clock. */
  angle?: number
  om?: false | ScopeOM
}

const center = 64
const reach = 128 * 0.42

/** Seven radials behind the sweep, a 32nd of a turn apart, inked only on the pixel checkerboard. */
function trailPath(angle: number) {
  let path = ''
  for (let t = 1; t < 8; t++) {
    const a = (angle - t * 360 / 32) * Math.PI / 180
    const tx = Math.round(center + Math.sin(a) * reach), ty = Math.round(center - Math.cos(a) * reach)
    const dx = Math.abs(tx - center), dy = Math.abs(ty - center)
    const sx = center < tx ? 1 : -1, sy = center < ty ? 1 : -1
    let x = center, y = center, error = dx - dy
    for (;;) {
      if ((x + y) % 2 === 0) path += `M${x} ${y}h1v1h-1Z`
      if (x === tx && y === ty) break
      const twice = 2 * error
      if (twice > -dy) { error -= dy; x += sx }
      if (twice < dx) { error += dx; y += sy }
    }
  }
  return path
}

function Scope({ blips, sweep = 'scanning', angle, om = {}, ...rest }: ScopeProps) {
  const plot = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState(0)
  const reducedMotion = usePrefersReducedMotion()
  const origin = sweep === 'still' ? 45 : 0
  const reading: ScopeReading = {
    blips, sweep, angle: angle ?? (sweep === 'still' ? origin : phase)
  }
  const caption = om && om.caption
  const description = [sweep + ' scope', ...blips.map(({ tag, kind, point }) =>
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
      <div ref={plot} className="tt-Scope" data-part="plot" role="img" aria-label={description}>
        {om && om.rangeGrid !== false &&
          <Grid system="polar" xRange={padRange} yRange={padRange} om={{ center: false }} />}
        <svg className="tt-Scope" data-part="trail" width="128" height="128" aria-hidden="true">
          <path className="tt-Scope" fill="var(--tt-line)" d={trailPath(reading.angle)} />
        </svg>
        <img className="tt-Scope" alt="" data-part="sweep" src={sweep === 'still' ? still : scanning}
          style={{ transform: `rotate(${reading.angle - origin}deg)` }} />
        {blips.map(blip => {
          const pos = project(blip.point, padRange, padRange)
          return (
            <div key={blip.id} className="tt-Scope" data-part="blip"
              style={{ left: `${pos.x}px`, top: `${pos.y}px` }}>
              <Blip kind={blip.kind} tone={blip.tone} above={({ tone }) =>
                om && om.tags && blip.tag !== undefined &&
                  <span className={cx('tt-Scope', pos.x > 64 && 'left')} data-part="tag"
                    style={{
                      background: `var(--tt-${tone})`,
                      top: `${Math.max(-pos.y + 1, Math.min(-8, 112 - pos.y))}px`
                    }}>{blip.tag}</span>} />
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
