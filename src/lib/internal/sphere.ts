import type { LatLon, Point } from '../types.js'
import { countries } from '../countries.js'
import { runs } from './world.js'

export type Projection = 'globe' | 'flat'
/** A plot in whole pixels. `center` is the place in the middle of it. */
export type View = Readonly<{ projection: Projection; width: number; height: number; center: LatLon }>

const degree = Math.PI / 180
/** The flat map leaves out the poles, which it would stretch the most. */
const north = 84
export const flatSpan = 140

let world: Uint8Array | undefined
function cells() {
  if (world) return world
  world = new Uint8Array(360 * 180)
  const digit = (i: number) => {
    const c = runs.charCodeAt(i)
    return c > 96 ? c - 71 : c > 64 ? c - 65 : c > 47 ? c + 4 : c === 43 ? 62 : 63
  }
  let at = 0
  for (let i = 0; i < runs.length; i += 3) {
    const run = digit(i) << 12 | digit(i + 1) << 6 | digit(i + 2)
    world.fill(run >> 10, at, at += run & 1023)
  }
  return world
}

/** 0 is water, 1 is land outside the list and n + 2 is `countries[n]`. */
function codeAt(lat: number, lon: number) {
  return cells()[Math.max(0, Math.min(179, Math.floor(90 - lat))) * 360 + ((Math.floor(lon + 180) % 360) + 360) % 360]
}

export function countryAt({ lat, lon }: LatLon) {
  return countries[codeAt(lat, lon) - 2]
}

/** Longitude from -180 up to 180. */
export function wrap(lon: number) {
  return ((lon + 180) % 360 + 360) % 360 - 180
}

/** The globe leaves a small margin inside its square, as Scope's outer ring does. */
export function globeRadius(width: number) {
  return Math.floor(width * 57 / 128)
}

/** Where a place lands in the plot, or nothing when it is out of sight. */
export function toPlot({ lat, lon }: LatLon, { projection, width, height, center }: View): Point | undefined {
  if (projection === 'flat') {
    const x = Math.round((wrap(lon - center.lon) + 180) / 360 * width), y = Math.round((north - lat) / flatSpan * height)
    return y < 0 || y >= height ? undefined : { x: Math.min(width - 1, x), y }
  }
  const r = globeRadius(width), a = lat * degree, b = (lon - center.lon) * degree
  const sin = Math.sin(center.lat * degree), cos = Math.cos(center.lat * degree)
  if (sin * Math.sin(a) + cos * Math.cos(a) * Math.cos(b) <= 0.02) return
  const x = Math.round(width / 2 + r * Math.cos(a) * Math.sin(b))
  const y = Math.round(width / 2 - r * (cos * Math.sin(a) - sin * Math.cos(a) * Math.cos(b)))
  return y >= height ? undefined : { x, y }
}

/** The place under a pixel. `depth` runs from 0 at the rim to 1 at the center. */
export function fromPlot(point: Point, { projection, width, height, center }: View): LatLon & { depth: number } | undefined {
  if (projection === 'flat') {
    return { lat: north - point.y / height * flatSpan, lon: wrap(point.x / width * 360 - 180 + center.lon), depth: 1 }
  }
  const r = globeRadius(width)
  const x = (point.x - width / 2) / r, y = (width / 2 - point.y) / r, flat = x * x + y * y
  if (flat >= 1) return
  const depth = Math.sqrt(1 - flat), sin = Math.sin(center.lat * degree), cos = Math.cos(center.lat * degree)
  return {
    lat: Math.asin(Math.max(-1, Math.min(1, y * cos + depth * sin))) / degree,
    lon: wrap(center.lon + Math.atan2(x, depth * cos - y * sin) / degree),
    depth
  }
}

/** Land as runs of whole cells, split by how each is inked: solid, thinned at the rim, or lit. */
export function landPaths(view: View, cell: number, region: string | undefined) {
  const lit = countries.findIndex(country => country.id === region) + 2 || 1
  const paths = { land: '', rim: '', region: '' }
  for (let y = 0; y < view.height; y += cell) {
    let from = 0, ink: keyof typeof paths | undefined
    for (let x = 0; x < view.width + cell; x += cell) {
      const place = x < view.width ? fromPlot({ x: x + cell / 2, y: y + cell / 2 }, view) : undefined
      const code = place ? codeAt(place.lat, place.lon) : 0
      const next = !code ? undefined : code === lit && code > 1 ? 'region' : place!.depth < 0.38 ? 'rim' : 'land'
      if (next === ink) continue
      if (ink) paths[ink] += `M${from} ${y}H${x}v${cell}H${from}Z`
      from = x
      ink = next
    }
  }
  return paths
}

/** The shortest way from one place to another, as pixels, broken where it leaves the plot. */
export function routePixels(from: LatLon, to: LatLon, view: View): Point[][] {
  const vector = ({ lat, lon }: LatLon) => [
    Math.cos(lat * degree) * Math.cos(lon * degree), Math.cos(lat * degree) * Math.sin(lon * degree), Math.sin(lat * degree)
  ]
  const a = vector(from), b = vector(to)
  const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))
  // Every route between opposite ends of the globe is equally short, so none is drawn.
  if (angle < 1e-6 || Math.PI - angle < 1e-6) return []
  const count = Math.max(2, Math.ceil(angle / degree / 3))
  const pieces: Point[][] = [[]]
  for (let i = 0; i <= count; i++) {
    const p = Math.sin((1 - i / count) * angle), q = Math.sin(i / count * angle)
    const [x, y, z] = a.map((n, axis) => n * p + b[axis] * q)
    const point = toPlot({ lat: Math.atan2(z, Math.hypot(x, y)) / degree, lon: Math.atan2(y, x) / degree }, view)
    const last = pieces.at(-1)!.at(-1)
    // A jump across half the flat map is its edge.
    if (!point || last && Math.abs(point.x - last.x) > view.width / 2) pieces.push([])
    if (point) pieces.at(-1)!.push(point)
  }
  return pieces.filter(piece => piece.length > 1)
}

/** A third of the way to the target, and all the way once it is close. */
export function ease(from: LatLon, to: LatLon): LatLon {
  const lat = to.lat - from.lat, lon = wrap(to.lon - from.lon)
  return Math.hypot(lat, lon) < 1 ? to : { lat: from.lat + lat * 0.32, lon: wrap(from.lon + lon * 0.32) }
}

export function sameLatLon(a: LatLon | undefined, b: LatLon | undefined) {
  return a?.lat === b?.lat && a?.lon === b?.lon
}
