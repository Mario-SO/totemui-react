import type { Curve } from '../types.js'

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

/** Fine adjustment: the pointer moves a control at a tenth of its usual rate while Shift is held. */
export const fine = 0.1

/** Where a value sits along its travel, from 0 to 1. */
export function toFraction(value: number, min: number, max: number, curve: Curve = 'linear') {
  if (curve === 'linear') return (value - min) / (max - min)
  if (!(min > 0)) throw new RangeError('A log curve requires min > 0')
  return Math.log(value / min) / Math.log(max / min)
}

/** The unrounded value at a point along the travel. */
export function fromFraction(fraction: number, min: number, max: number, curve: Curve = 'linear') {
  if (curve === 'linear') return min + (max - min) * fraction
  if (!(min > 0)) throw new RangeError('A log curve requires min > 0')
  return min * (max / min) ** fraction
}

/**
 * Move by whole steps. On a log curve a step is a hundredth of the travel, so each one is the
 * same distance on screen, but never less than `step`.
 */
export function nudge(value: number, count: number, min: number, max: number, step: number, curve: Curve = 'linear') {
  if (curve === 'linear') return setting(value + count * step, min, max, step)
  const travel = Math.max(0, Math.min(1, toFraction(value, min, max, curve) + count / 100))
  const next = setting(fromFraction(travel, min, max, curve), min, max, step)
  return next === value ? setting(value + Math.sign(count) * step, min, max, step) : next
}

/** Lengths land on whole pixels so that ticks and dithers stay sharp. */
export function pixels(length: number, least: number) {
  if (!Number.isFinite(length)) throw new RangeError('Expected a finite length in pixels')
  return Math.max(least, Math.round(length))
}
