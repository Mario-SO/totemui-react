import { memo, type CSSProperties } from 'react'
import type { Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { durationText } from '../internal/timeline.js'

export type LogLevel = 'info' | 'good' | 'warn' | 'error'
export type LogEntry = Readonly<{
  id: string | number
  text: string
  /** Seconds, or text of your own. */
  time?: number | string
  source?: string
  level?: LogLevel
}>
export type LogReading = Readonly<{ entries: readonly LogEntry[]; latest?: LogEntry }>
export type LogOM = { time?: boolean; level?: boolean; source?: boolean }
export type LogProps = RootProps & Regions<LogReading> & {
  label: string
  /** Oldest first. */
  entries: readonly LogEntry[]
  /** Visible lines. Older ones scroll. */
  lines?: number
  om?: false | LogOM
}

const levels: Record<LogLevel, { tone: Tone; word: string }> = {
  info: { tone: 'blue', word: 'INF' }, good: { tone: 'green', word: 'OK' },
  warn: { tone: 'pink', word: 'WRN' }, error: { tone: 'red', word: 'ERR' }
}

function Log({ label, entries, lines = 6, om, ...rest }: LogProps) {
  const reading: LogReading = { entries, latest: entries.at(-1) }
  const parts = om === false ? { time: false, level: false, source: false } : { time: true, level: true, source: true, ...om }

  return (
    <Frame {...rest} family="Log" reading={reading}>
      <div className="tt-Log tt--log" role="log" aria-label={label} tabIndex={0}
        style={{ '--lines': Math.max(1, Math.round(lines)) } as CSSProperties}>
        <div className="tt-Log tt--lines">
        {entries.map(({ id, text, time, source, level = 'info' }) =>
          <div key={id} className="tt-Log" data-part="entry" data-level={level}>
            {parts.time && time !== undefined &&
              <span className="tt-Log" data-part="time">{typeof time === 'number' ? durationText(time) : time}</span>}
            {parts.level &&
              <span className="tt-Log" data-part="level" style={{ color: `var(--tt-${levels[level].tone})` }}>{levels[level].word}</span>}
            {parts.source && source !== undefined && <span className="tt-Log" data-part="source">{source}</span>}
            <span className="tt-Log" data-part="text">{text}</span>
          </div>)}
        </div>
      </div>
    </Frame>
  )
}

export default memo(Log)
