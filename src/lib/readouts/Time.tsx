import { memo } from 'react'
import type { Part, Region, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import Glyph from '../internal/Glyph.js'
import { cx } from '../internal/part.js'
import { durationText } from '../internal/timeline.js'
import Label, { type LabelProps } from './Label.js'
import advance from '../assets/advance.svg'

/** Clock instants display in UTC. Other formats take a duration in seconds. */
type Input =
  | { format: 'clock'; value: Date }
  | { format: 'relative' | 'elapsed' | 'remaining'; value: number }
export type TimeReading = Readonly<Input & { text: string; fraction: string }>
export type TimeOM = {
  label?: true | string | Part<TimeReading, LabelProps>
  fraction?: boolean | Region<TimeReading>
}
export type TimeProps = RootProps & Regions<TimeReading> & Input & { om?: false | TimeOM }

const captions = { clock: 'AT', relative: 'SENT', elapsed: 'RUN', remaining: 'LEFT' }

function read(format: Input['format'], value: Input['value']): TimeReading {
  if (format === 'clock') {
    if (typeof value === 'number' || !Number.isFinite(value.getTime())) {
      throw new RangeError('Time clock requires a valid Date')
    }
    const iso = value.toISOString().split('T')[1]
    return { format, value: new Date(value), text: iso.slice(0, 8), fraction: iso.slice(8, 11) }
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError('Time requires finite seconds')
  }
  const seconds = Math.abs(value)
  const whole = Math.floor(seconds)
  const text = format === 'relative' ? String(whole) : (format === 'remaining' ? '-' : '') + durationText(whole)
  // Use decimal digits to truncate hundredths without losing a digit at values like 0.29.
  const digits = seconds < 0.01 ? '' : String(seconds).split('.')[1] ?? ''
  return { format, value, text, fraction: '.' + digits.slice(0, 2).padEnd(2, '0') }
}

function Time({ format, value, om, ...rest }: TimeProps) {
  const reading = read(format, value)
  const label = om ? om.label : undefined
  const fraction = om && om.fraction

  return (
    <Frame {...rest} family="Time" reading={reading} data-format={format}>
      <div className="tt-Time tt--time">
        {label !== false && label !== undefined && (
          <div className="tt-Time" data-part="label">
            {typeof label === 'function' ? label(reading)
              : typeof label === 'object' ? <Label {...label} tone={label.tone ?? 'muted'} />
                : <Label text={label === true ? captions[format] : label} tone="muted" />}
          </div>
        )}
        <div className="tt-Time" data-part="reading">
          {format === 'elapsed' && <Glyph src={advance} width={10} height={13} color="var(--tt-green)" />}
          <span className={cx('tt-Time', format === 'remaining' && 'tt--remaining')} data-part="value">{reading.text}</span>
          {fraction && (
            <div className="tt-Time" data-part="fraction">
              {typeof fraction === 'function' ? fraction(reading)
                : <span className="tt-Time">{reading.fraction}</span>}
            </div>
          )}
          {format === 'relative' && <Label text="s" />}
        </div>
        {format === 'relative' && <Label text="AGO" tone="pink" />}
      </div>
    </Frame>
  )
}

export default memo(Time)
