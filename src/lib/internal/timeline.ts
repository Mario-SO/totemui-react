import type { Interval } from '../types.js'

const pad = (n: number) => String(n).padStart(2, '0')

/** Elapsed labels use minutes and seconds. The caller supplies any direction or sign. */
export function durationText(seconds: number) {
  if (!Number.isFinite(seconds)) throw new RangeError('Expected finite seconds')
  const whole = Math.floor(Math.abs(seconds))
  return pad(Math.floor(whole / 60)) + ':' + pad(whole % 60)
}

/** Both endpoints occupy a pixel. The caller decides whether to omit offscreen events. */
export function timePixel(time: number, [start, end]: Interval, width: number) {
  if (!(end > start && Number.isFinite(end - start) && Number.isFinite(time))) {
    throw new RangeError('Expected a finite time and a positive time window')
  }
  const fraction = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return Math.round(fraction * (width - 1))
}
