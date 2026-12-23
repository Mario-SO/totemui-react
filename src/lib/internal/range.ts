export function setting(value: number, min: number, max: number, step: number) {
  const count = (max - min) / step
  const tolerance = Math.min(1e-7, 8 * Number.EPSILON * count)
  if (!(min < max && step > 0 && Number.isFinite(count) && Math.round(count) >= 1)
    || Math.abs(count - Math.round(count)) > tolerance) {
    throw new RangeError('Expected finite min < max and a positive step that divides the range')
  }
  if (!Number.isFinite(value)) throw new RangeError('Expected a finite value')
  const index = Math.round((value - min) / step + tolerance)
  if (index <= 0) return min
  if (index >= Math.round(count)) return max
  return Number((min + step * index).toPrecision(15))
}
