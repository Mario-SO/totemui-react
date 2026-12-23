import type { AxisRange, Point } from '../types.js'
import { setting } from './range.js'

export const padRange: AxisRange = { min: -64, max: 64, step: 1 }
export const plotSize = 128

function fraction(n: number, { min, max }: AxisRange) {
  if (!(max > min && Number.isFinite(max - min) && Number.isFinite(n))) {
    throw new RangeError('Expected a finite coordinate and increasing axis bounds')
  }
  return Math.max(0, Math.min(1, (n - min) / (max - min)))
}

/** Preserve the origin and clip the far edge to the last visible pixel. */
export function project(point: Point, xRange: AxisRange, yRange: AxisRange, size = plotSize): Point {
  return {
    x: Math.min(size - 1, Math.round(size * fraction(point.x, xRange))),
    y: Math.min(size - 1, Math.round(size * (1 - fraction(point.y, yRange))))
  }
}

/** Map the pointer back into the same axes. Positive Y is up. */
export function unproject(pixel: Point, xRange: AxisRange, yRange: AxisRange, size = plotSize): Point {
  function value(n: number, { min, max, step = 1 }: AxisRange) {
    return setting(min + (max - min) * n / size, min, max, step)
  }
  return { x: value(pixel.x, xRange), y: value(size - pixel.y, yRange) }
}

/** Bresenham segments keep the one-pixel path sharp even when a trail doubles back. */
export function pixelPath(projected: readonly Point[], paint?: (step: number) => boolean) {
  let path = ''
  let step = 0
  for (let i = 1; i < projected.length; i++) {
    let { x, y } = projected[i - 1]
    const next = projected[i]
    const dx = Math.abs(next.x - x), dy = Math.abs(next.y - y)
    const sx = x < next.x ? 1 : -1, sy = y < next.y ? 1 : -1
    let error = dx - dy
    for (;;) {
      if (!paint || paint(step)) path += `M${x} ${y}h1v1h-1Z`
      if (x === next.x && y === next.y) break
      step++
      const twice = 2 * error
      if (twice >= -dy) { error -= dy; x += sx }
      if (twice <= dx) { error += dx; y += sy }
    }
  }
  return path
}
