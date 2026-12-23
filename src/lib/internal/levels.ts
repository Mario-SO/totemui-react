import type { Tone } from '../types.js'

export type LogLevel = 'info' | 'good' | 'warn' | 'error'

/** How a message's level looks and reads. */
export const levels: Record<LogLevel, { tone: Tone; word: string }> = {
  info: { tone: 'blue', word: 'INF' }, good: { tone: 'green', word: 'OK' },
  warn: { tone: 'pink', word: 'WRN' }, error: { tone: 'red', word: 'ERR' }
}
