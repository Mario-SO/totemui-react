type Point = { x: number; y: number; value: number }

/** Draw samples as whole pixels: `trace` is the line and `checker` the dither below it. */
export function project(samples: readonly number[], plot: 'line' | 'stepped' | 'bars' | 'filled', min: number, max: number,
  width: number, height: number) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || !(min < max)) {
    throw new RangeError('A plot requires finite bounds with min < max')
  }
  // A connected trace occupies one vertical interval per pixel column, even
  // when many samples project to the same x. Keep both ends of each spike.
  const top = new Uint16Array(width).fill(height)
  const bottom = new Uint16Array(width)
  const fill = new Uint16Array(width).fill(height - 1)
  function mark(x: number, y: number) {
    top[x] = Math.min(top[x], y)
    bottom[x] = Math.max(bottom[x], y)
  }

  let low: Point | undefined
  let high: Point | undefined
  let latest: Point | undefined
  let count = 0
  const spacing = samples.length > 1 ? (width - 3) / (samples.length - 1) : width - 3
  for (let i = 0; i < samples.length; i++) {
    const value = samples[i]
    if (!Number.isFinite(value)) continue
    count++
    const x = samples.length === 1 ? width - 2 : 1 + Math.round(i * spacing)
    const fraction = Math.max(0, Math.min(1, (value - min) / (max - min)))
    const y = Math.round(height - 4 - fraction * (height - 7))
    const point = { x, y, value }
    if (!low || value < low.value) low = point
    if (!high || value > high.value) high = point

    mark(x, y)
    if (plot === 'bars') {
      if (spacing >= 4) {
        mark(x - 1, y)
        mark(x + 1, y)
      }
    } else if (latest) {
      const dx = x - latest.x
      const dy = y - latest.y
      if (plot === 'stepped') {
        for (let column = latest.x + 1; column <= x; column++) mark(column, latest.y)
      } else {
        // Round distance along the dominant axis, breaking ties toward the next point.
        const steps = Math.max(dx, Math.abs(dy))
        for (let j = 1; j < steps; j++) {
          mark(latest.x + Math.round(j * dx / steps),
            latest.y + Math.sign(dy) * Math.round(j * Math.abs(dy) / steps))
        }
        if (plot === 'filled') {
          for (let j = 0; j < dx; j++) {
            fill[latest.x + j] = Math.round(latest.y + j * dy / dx) + 2
          }
        }
      }
    }
    latest = point
  }

  let trace = ''
  let checker = ''
  for (let x = 0; x < top.length; x++) {
    if (top[x] === height) continue
    const end = plot === 'bars' ? height - 1 : bottom[x] + 1
    trace += `M${x} ${top[x]}h1V${end}H${x}Z`
    for (let y = fill[x] + ((fill[x] + x) % 2); y < height - 1; y += 2) {
      checker += `M${x} ${y}h1v1h-1Z`
    }
  }
  return { low, high, latest, count, trace, checker }
}
