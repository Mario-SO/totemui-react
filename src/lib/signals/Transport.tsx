import { memo, type ComponentProps, type CSSProperties, type KeyboardEvent } from 'react'
import type { Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import Glyph from '../internal/Glyph.js'
import { cx, renderPart } from '../internal/part.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Time, { type TimeProps } from '../readouts/Time.js'
import Value, { type ValueProps } from '../readouts/Value.js'
import Button from './Button.js'
import paused from '../assets/status-paused.svg'
import playing from '../assets/status-playing.svg'
import play from '../assets/play.svg'
import pause from '../assets/pause.svg'

export type TransportCommand = 'back' | 'play' | 'pause' | 'stop' | 'forward'
export type TransportReading = Readonly<{
  label: string
  playback: 'paused' | 'playing' | 'stopped'
  position: number
  duration: number
  fraction: number
  disabled: boolean
}>
type Clock = Owned<TimeProps, 'format' | 'value'>
export type TransportOM = {
  status?: Part<TransportReading, Owned<LabelProps, 'text'>>
  clock?: Part<TransportReading, { position?: Clock; duration?: Clock }>
  speed?: number | Part<TransportReading, ValueProps>
  progress?: Part<TransportReading, Owned<ValueProps, 'value'>>
  binding?: Part<TransportReading, BindingProps>
}
type Native = Omit<ComponentProps<'div'>, keyof RootProps | 'children' | 'role'>
export type TransportProps = Native & RootProps & Regions<TransportReading> & {
  label: string
  playback: TransportReading['playback']
  position: number
  duration: number
  disabled?: boolean
  om?: false | TransportOM
  onCommand: (command: TransportCommand) => void
}


function preventRepeat(event: KeyboardEvent) {
  if (event.repeat && event.key === 'Enter') event.preventDefault()
}

function Transport({
  label, playback, position, duration, disabled = false, om, onCommand,
  className, style, above, below, leading, trailing, ...native
}: TransportProps) {
  const fraction = duration > 0 ? Math.max(0, Math.min(1, position / duration)) : 0
  const reading: TransportReading = { label, playback, position, duration, fraction, disabled }
  const parts = om || {}
  const running = playback === 'playing'

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="Transport" reading={reading}>
      <div className="tt-Transport tt--stack">
        {renderPart(parts.status, reading, props =>
          <div className="tt-Transport" data-part="status">
            {playback === 'stopped' ? <span className="tt-Transport tt--square" />
              : <Glyph src={running ? playing : paused} width={7} height={7} color={`var(--tt-${running ? 'green' : 'pink'})`} />}
            <Label tone={running ? 'green' : playback === 'paused' ? 'pink' : 'red'} {...props}
              text={playback.toUpperCase()} />
          </div>)}
        <div aria-label={label} {...native} className="tt-Transport" role="group" data-part="control"
          data-playback={playback}>
          <Button action="<" aria-label="Back" disabled={disabled} onKeyDown={preventRepeat}
            onClick={() => onCommand('back')} />
          <button className="tt-Transport" type="button" aria-label={running ? 'Pause' : 'Play'} disabled={disabled}
            onKeyDown={preventRepeat} onClick={() => onCommand(running ? 'pause' : 'play')}>
            <span className="tt-Transport tt--key" style={{ '--key': `var(--tt-${running ? 'green' : 'blue'})` } as CSSProperties}>
              <Glyph src={running ? pause : play} width={21} height={21} />
            </span>
          </button>
          <button className="tt-Transport tt--stop" type="button" aria-label="Stop" disabled={disabled}
            onKeyDown={preventRepeat} onClick={() => onCommand('stop')}>
            <span className={cx('tt-Transport', playback === 'stopped' && 'tt--filled')} />
          </button>
          <Button action=">" aria-label="Forward" disabled={disabled} onKeyDown={preventRepeat}
            onClick={() => onCommand('forward')} />
        </div>
        {renderPart(parts.clock, reading, props =>
          <div className="tt-Transport" data-part="clock">
            <Time {...props.position} format="elapsed" value={position} />
            <span className="tt-Transport tt--separator">/</span>
            <div className="tt-Transport tt--duration"><Time {...props.duration} format="elapsed" value={duration} /></div>
          </div>)}
        {typeof parts.speed === 'function' ? parts.speed(reading)
          : parts.speed !== undefined && parts.speed !== false &&
            <Value treatment="plain" om={{ prefix: 'RATE', unit: 'X' }}
              {...typeof parts.speed === 'number' ? { value: parts.speed.toFixed(2) } : parts.speed} />}
        {renderPart(parts.progress, reading, props =>
          <div className="tt-Transport" data-part="progress">
            <span className="tt-Transport tt--segments" aria-hidden="true"
              style={{ '--fill': fraction * 100 + '%' } as CSSProperties} />
            <Value treatment="plain" om={{ unit: '%' }} {...props} value={Math.round(fraction * 100)} />
          </div>)}
        {renderPart(parts.binding, reading, props => <Binding {...props} />)}
      </div>
    </Frame>
  )
}

export default memo(Transport)
