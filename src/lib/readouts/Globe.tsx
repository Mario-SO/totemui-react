import { memo, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { countries, type Country } from '../countries.js'
import type { Face, LatLon, Point, Region, Regions, RootProps, Tone } from '../types.js'
import Dial from '../internal/Dial.js'
import Frame from '../internal/Frame.js'
import Glyph from '../internal/Glyph.js'
import { pixelPath, plotSize } from '../internal/position.js'
import { pixels } from '../internal/range.js'
import { countryAt, ease, flatSpan, fromPlot, globeRadius, landPaths, routePixels, sameLatLon, toPlot, wrap, type Projection, type View } from '../internal/sphere.js'
import { useBindable, useIsomorphicLayoutEffect, useLive, usePrefersReducedMotion, useSteps } from '../internal/state.js'
import Target from '../internal/Target.js'
import type { BlipKind } from './Blip.js'
import Label from './Label.js'
import Value from './Value.js'
import grip from '../assets/grip.svg'

export type GlobeBlip = LatLon & Readonly<{
  id: string
  /** `'diamond'` by default. */
  kind?: BlipKind
  tone?: Tone
  tag?: string
  /** Accessible name when the blip can be selected. The tag or id by default. */
  label?: string
}>
/** The shortest way between two places. Name a blip by its id, or give a position. */
export type GlobeRoute = Readonly<{ from: string | LatLon; to: string | LatLon; tone?: Tone }>
export type GlobeReading = Readonly<{
  projection: Projection
  /** The place in the middle of the plot right now, including while it turns. */
  center: LatLon
  blips: readonly GlobeBlip[]
  selected?: string
  region?: Country
}>
/** Place overlay content with the projection the blips use. `project` returns nothing for a place out of sight. */
export type GlobePlot = Readonly<{ width: number; height: number; project: (place: LatLon) => Point | undefined }>
export type GlobeOM = {
  /** Country codes around the rim, to turn through and pick from. For the globe projection. */
  dial?: boolean
  tags?: boolean
  /** The dots behind the land. */
  grid?: boolean
  /** The mark on the region. It keeps small countries findable. */
  pin?: boolean
  /** Longitudes under the flat map. */
  axis?: boolean
  /** The position of the region, or of the center when there is none. */
  coordinates?: boolean | Region<GlobeReading>
}
export type GlobeProps = RootProps & Regions<GlobeReading> & {
  /** Accessible name. */
  label?: string
  projection?: Projection
  blips?: readonly GlobeBlip[]
  routes?: readonly GlobeRoute[]
  /** The id of the selected blip. */
  selected?: string
  /** Supply this to make every blip a button. */
  onSelectedChange?: (id: string) => void
  /** The lit country, by its ISO 3166-1 alpha-3 code. The globe turns to face it. */
  region?: string
  /** Supply this, or show the dial, to let people pick a country. */
  onRegionChange?: (id: string) => void
  /** The countries on offer, by code. All of them by default. */
  regions?: readonly string[]
  /** The place to face. The region by default. */
  center?: LatLon
  onCenterChange?: (center: LatLon) => void
  /** Turn by dragging or with the arrow keys. */
  drag?: boolean
  /** Turn slowly until a region is lit. */
  spin?: boolean
  /** Width of the plot in whole pixels. The globe is square and the flat map is wider than it is tall. */
  size?: number
  /** Cut the plot off below this many pixels, to show a globe as a horizon. */
  height?: number
  /** Side of a land cell in whole pixels, including its 1 px gap. */
  cell?: number
  /** Color of the lit region. */
  tone?: Face
  /** Draw in plot pixels. It sits under the blips and ignores the pointer. */
  overlay?: (plot: GlobePlot) => ReactNode
  om?: false | GlobeOM
}

const home: LatLon = { lat: 20, lon: 0 }
const everywhere = new Map(countries.map(country => [country.id, country]))

const limit = (lat: number) => Math.max(-80, Math.min(80, lat))
/** Face a country from nearer the equator, so that north stays up and the poles stay at the edge. */
const facing = ({ lat, lon }: LatLon): LatLon => ({ lat: lat * 0.6, lon })
const degrees = (n: number, positive: string, negative: string) =>
  Math.abs(n).toFixed(1).padStart(4, '0') + (n < 0 ? negative : positive)
const coordinates = ({ lat, lon }: LatLon) => [degrees(lat, 'N', 'S'), degrees(lon, 'E', 'W')] as const

/** The country whose longitude is nearest, for a dial with nothing chosen. */
function nearest(list: readonly Country[], lon: number) {
  let best = 0
  list.forEach((country, i) => {
    if (Math.abs(wrap(country.lon - lon)) < Math.abs(wrap(list[best].lon - lon))) best = i
  })
  return best
}

function Globe({
  label = 'World', projection = 'globe', blips = [], routes = [], selected, onSelectedChange,
  region, onRegionChange, regions, center, onCenterChange, drag = false, spin = false,
  size = plotSize, height, cell, tone = 'pink', overlay, om = {}, ...rest
}: GlobeProps) {
  const id = useId()
  const plot = useRef<HTMLDivElement>(null)
  const reducedMotion = usePrefersReducedMotion()
  const flat = projection === 'flat'
  const wide = pixels(size, 64)
  const full = flat ? Math.round(wide * flatSpan / 360) : wide
  const tall = height === undefined ? full : Math.min(full, pixels(height, 24))
  const side = cell === undefined ? wide < 320 ? 3 : 4 : pixels(cell, 2)

  const [regionId, setRegion] = useBindable(region, onRegionChange as ((id: string | undefined) => void) | undefined)
  const lit = regionId === undefined ? undefined : everywhere.get(regionId)
  const offered = regions ? countries.filter(country => regions.includes(country.id)) : countries

  // Without `center`, the globe keeps the place it was last turned to.
  const [held, setHeld] = useBindable<LatLon | undefined>(center, center && onCenterChange as (next: LatLon | undefined) => void, sameLatLon)
  const [gesture, setGesture, getGesture] = useLive<{ pointer: number; x: number; y: number; from: LatLon; moved: boolean } | undefined>(undefined)
  const target = held ?? (lit && !flat ? facing(lit) : home)
  const [motion, setMotion] = useState({ target, view: target, turning: false })
  let view = motion.view
  if (!sameLatLon(motion.target, target)) {
    // Small moves, such as a center driven by a clock, land at once. Larger ones turn.
    const far = Math.hypot(target.lat - view.lat, wrap(target.lon - view.lon)) > 6
    const turning = far && !gesture && !reducedMotion
    if (!turning) view = target
    setMotion({ target, view, turning })
  }
  const spinning = spin && !lit && !gesture && !reducedMotion
  useSteps(plot, motion.turning || spinning, () => setMotion(({ target, view, turning }) => {
    if (!turning) return { target, view: { ...view, lon: wrap(view.lon - 1.5) }, turning }
    const next = ease(view, target)
    return { target, view: next, turning: next !== target }
  }))

  function turn(next: LatLon) {
    setHeld(next)
    if (!center) onCenterChange?.(next)
  }

  // A new region takes over from wherever the globe was turned to.
  const seen = useRef(regionId)
  useIsomorphicLayoutEffect(() => {
    if (seen.current === regionId) return
    seen.current = regionId
    if (lit && !flat) turn(facing(lit))
  })

  const seenFrom: View = { projection, width: wide, height: tall, center: flat ? { lat: 0, lon: view.lon } : view }
  const project = (place: LatLon) => toPlot(place, seenFrom)
  const land = landPaths(seenFrom, side, lit?.id)
  const reading: GlobeReading = { projection, center: view, blips, selected, region: lit }
  const radius = globeRadius(wide)
  const dial = !flat && !!om && !!om.dial
  const picks = !!onRegionChange || dial
  // The dial reaches past the plot by this much.
  const above = dial ? Math.max(0, radius + 40 - wide / 2) : 0
  const beside = dial ? Math.max(0, radius + 45 - wide / 2) : 0
  const pin = lit && !(om === false || om.pin === false) ? project(lit) : undefined
  const grid = !(om === false || om.grid === false)
  const places = new Map(blips.map(blip => [blip.id, blip]))
  const place = (end: string | LatLon) => typeof end === 'string' ? places.get(end) : end
  const [lat, lon] = coordinates(lit ?? view)
  const interactive = !!onSelectedChange || drag || picks
  const description = [label, flat ? 'map' : 'globe', lit?.label, ...blips.map(({ id, tag, label }) => label ?? tag ?? id)]
    .filter(Boolean).join(', ')
  const spacing = wide < 480 ? 60 : 30
  const meridians = flat ? Array.from({ length: 360 / spacing }, (_, i) => i * spacing - 180)
    .map(lon => ({ lon, x: toPlot({ lat: 0, lon }, seenFrom)!.x })) : []

  function press(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0 || getGesture()) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setGesture({ pointer: event.pointerId, x: event.clientX, y: event.clientY, from: view, moved: false })
  }

  function move(event: PointerEvent<HTMLElement>) {
    const start = getGesture()
    if (start?.pointer !== event.pointerId) return
    const scale = wide / event.currentTarget.getBoundingClientRect().width
    const dx = (event.clientX - start.x) * scale, dy = (event.clientY - start.y) * scale
    if (!start.moved && Math.hypot(dx, dy) < 4) return
    if (!start.moved) setGesture({ ...start, moved: true })
    if (!drag) return
    const rate = flat ? 360 / wide : 180 / Math.PI / radius
    turn({ lat: flat ? start.from.lat : limit(start.from.lat + dy * rate), lon: wrap(start.from.lon - dx * rate) })
  }

  function release(event: PointerEvent<HTMLElement>) {
    const start = getGesture()
    if (start?.pointer !== event.pointerId) return
    setGesture(undefined)
    if (start.moved || !picks) return
    const box = event.currentTarget.getBoundingClientRect(), scale = wide / box.width
    const at = fromPlot({ x: (event.clientX - box.left) * scale, y: (event.clientY - box.top) * scale }, seenFrom)
    const country = at && countryAt(at)
    if (country && offered.includes(country)) setRegion(country.id)
  }

  function nudge(event: KeyboardEvent) {
    const steps: Record<string, [number, number]> = { ArrowLeft: [0, -5], ArrowRight: [0, 5], ArrowUp: [5, 0], ArrowDown: [-5, 0] }
    const step = steps[event.key]
    if (!step || event.ctrlKey || event.metaKey || event.altKey) return
    event.preventDefault()
    turn({ lat: flat ? view.lat : limit(view.lat + step[0]), lon: wrap(view.lon + step[1]) })
  }

  return (
    <Frame {...rest} family="Globe" reading={reading} data-projection={projection}>
      <div className="tt-Globe tt--globe">
        <div className="tt-Globe tt--stage" style={{ padding: `${above}px ${beside}px 0` }}>
          <div ref={plot} className="tt-Globe" data-part="plot" role={interactive ? 'group' : 'img'} aria-label={description}
            style={{ '--plot': wide + 'px', '--height': tall + 'px' } as CSSProperties}>
            <svg className="tt-Globe" width={wide} height={tall} aria-hidden="true">
              <defs>
                {([['solid', 'var(--tt-muted)'], ['lit', `var(--tt-${tone})`]] as const).map(([name, fill]) =>
                  <pattern key={name} id={id + name} width={side} height={side} patternUnits="userSpaceOnUse">
                    <rect width={side - 1} height={side - 1} fill={fill} shapeRendering="crispEdges" />
                  </pattern>)}
                {/* Every other cell, as the sweep of a Scope fades. */}
                <pattern id={id + 'rim'} width={side * 2} height={side * 2} patternUnits="userSpaceOnUse">
                  <path d={`M0 0h${side - 1}v${side - 1}H0ZM${side} ${side}h${side - 1}v${side - 1}h${1 - side}Z`}
                    fill="var(--tt-muted)" shapeRendering="crispEdges" />
                </pattern>
                <pattern id={id + 'sea'} width={side * 4} height={side * 4} patternUnits="userSpaceOnUse">
                  <rect width="1" height="1" fill="var(--tt-line)" shapeRendering="crispEdges" />
                </pattern>
              </defs>
              {!flat && <>
                {grid && <circle data-part="grid" cx={wide / 2} cy={wide / 2} r={radius - 2} fill={`url(#${id}sea)`} />}
                <circle cx={wide / 2} cy={wide / 2} r={radius - 0.5} fill="none" stroke="var(--tt-line)" />
              </>}
              {flat && grid && <path data-part="grid" fill="none" stroke="var(--tt-line)" strokeDasharray="1 3" shapeRendering="crispEdges"
                d={meridians.map(({ x }) => `M${x + 0.5} 0V${tall}`).join('') + [60, 30, 0, -30].map(lat => {
                  const at = project({ lat, lon: view.lon })
                  return at ? `M0 ${at.y + 0.5}H${wide}` : ''
                }).join('')} />}
              <path data-part="land" d={land.land} fill={`url(#${id}solid)`} />
              <path data-part="rim" d={land.rim} fill={`url(#${id}rim)`} />
              <path data-part="region" d={land.region} fill={`url(#${id}lit)`} />
              {routes.map(({ from, to, tone = 'green' }, i) => {
                const a = place(from), b = place(to)
                return a && b && <path key={i} data-part="route" fill={`var(--tt-${tone})`} shapeRendering="crispEdges"
                  d={routePixels(a, b, seenFrom).map(piece => pixelPath(piece, step => step % 4 < 2)).join('')} />
              })}
            </svg>
            {(drag || picks) &&
              <div className="tt-Globe" data-part="surface" data-drag={drag || undefined} data-active={gesture?.moved || undefined}
                onPointerDown={press} onPointerMove={move} onPointerUp={release}
                onPointerCancel={() => setGesture(undefined)} onLostPointerCapture={() => setGesture(undefined)}
                {...drag && {
                  role: 'slider', tabIndex: 0, 'aria-label': label + ' position', 'aria-valuemin': -180, 'aria-valuemax': 180,
                  'aria-valuenow': Math.round(view.lon), 'aria-valuetext': coordinates(view).join(' '), onKeyDown: nudge
                }} />}
            {pin && <span className="tt-Globe" data-part="pin" style={{ left: pin.x, top: pin.y }}>
              <Glyph src={grip} width={12} height={12} color="var(--tt-paper)" />
            </span>}
            {overlay && <div className="tt-Globe" data-part="overlay">{overlay({ width: wide, height: tall, project })}</div>}
            {blips.map(({ kind = 'diamond', ...blip }) => {
              const at = project(blip)
              return at && <Target key={blip.id} {...blip} kind={kind} at={at} width={wide} height={tall}
                tagged={!!om && !!om.tags} selected={blip.id === selected} onSelect={onSelectedChange} />
            })}
          </div>
          {picks &&
            <Dial label={label + ' region'} countries={offered} value={lit && offered.includes(lit) ? lit : undefined}
              index={lit && offered.includes(lit) ? offered.indexOf(lit) : nearest(offered, view.lon)}
              radius={radius} center={{ x: beside + wide / 2, y: above + wide / 2 }} show={dial} onPick={setRegion} />}
        </div>
        {flat && om && om.axis &&
          <div className="tt-Globe" data-part="axis" aria-hidden="true" style={{ width: wide }}>
            {/* A label at the very edge would be cut in half. */}
            {meridians.filter(({ x }) => x > 16 && x < wide - 16).map(({ lon, x }) =>
              <span key={lon} className="tt-Globe" style={{ left: x }}>
                {String(Math.abs(lon)).padStart(3, '0') + (lon % 180 === 0 ? '' : lon < 0 ? 'W' : 'E')}
              </span>)}
          </div>}
        {om && om.coordinates &&
          <div className="tt-Globe" data-part="coordinates">
            {typeof om.coordinates === 'function' ? om.coordinates(reading) : <>
              {lit && <span className="tt-Globe tt--pair"><Label tone="muted" text="REGION" /><Value value={lit.id} /></span>}
              <span className="tt-Globe tt--pair"><Label tone="muted" text="LAT" /><Value treatment="accent" value={lat} /></span>
              <span className="tt-Globe tt--pair"><Label tone="muted" text="LON" /><Value treatment="accent" value={lon} /></span>
            </>}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(Globe)
