import { memo, type ComponentProps, type CSSProperties, type KeyboardEvent } from 'react'
import type { Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Time, { type TimeProps } from '../readouts/Time.js'
import Value, { type ValueProps } from '../readouts/Value.js'
import Button from './Button.js'
import paused from '../assets/c240768a14699449.svg'
import playing from '../assets/a45266028440f27a.svg'
import play from '../assets/b352f65ac6191462.svg'
import playHover from '../assets/fe35aa30e26738eb.svg'
import playActive from '../assets/cfee4092196bd676.svg'
import pause from '../assets/a605f8d3b78d93e8.svg'
import pauseHover from '../assets/70162af5104809ee.svg'
import pauseActive from '../assets/1f1c3207e521a17c.svg'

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

const playArt = {
  '--normal': `url("${play}")`, '--hover': `url("${playHover}")`, '--pressed': `url("${playActive}")`
} as CSSProperties
const pauseArt = {
  '--normal': `url("${pause}")`, '--hover': `url("${pauseHover}")`, '--pressed': `url("${pauseActive}")`
} as CSSProperties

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
      <div className="tt-Transport stack">
        {renderPart(parts.status, reading, props =>
          <div className="tt-Transport" data-part="status">
            {playback === 'stopped' ? <span className="tt-Transport square" />
              : <img className="tt-Transport" src={running ? playing : paused} width="7" height="7" alt="" />}
            <Label tone={running ? 'green' : playback === 'paused' ? 'pink' : 'red'} {...props}
              text={playback.toUpperCase()} />
          </div>)}
        <div aria-label={label} {...native} className="tt-Transport" role="group" data-part="control"
          data-playback={playback}>
          <Button action="<" aria-label="Back" disabled={disabled} onKeyDown={preventRepeat}
            onClick={() => onCommand('back')} />
          <button className="tt-Transport" type="button" aria-label={running ? 'Pause' : 'Play'} disabled={disabled}
            onKeyDown={preventRepeat} onClick={() => onCommand(running ? 'pause' : 'play')}>
            <span className="tt-Transport key" style={running ? pauseArt : playArt} />
          </button>
          <button className="tt-Transport stop" type="button" aria-label="Stop" disabled={disabled}
            onKeyDown={preventRepeat} onClick={() => onCommand('stop')}>
            <span className={cx('tt-Transport', playback === 'stopped' && 'filled')} />
          </button>
          <Button action=">" aria-label="Forward" disabled={disabled} onKeyDown={preventRepeat}
            onClick={() => onCommand('forward')} />
        </div>
        {renderPart(parts.clock, reading, props =>
          <div className="tt-Transport" data-part="clock">
            <Time {...props.position} format="elapsed" value={position} />
            <span className="tt-Transport separator">/</span>
            <div className="tt-Transport duration"><Time {...props.duration} format="elapsed" value={duration} /></div>
          </div>)}
        {typeof parts.speed === 'function' ? parts.speed(reading)
          : parts.speed !== undefined && parts.speed !== false &&
            <Value treatment="plain" om={{ prefix: 'RATE', unit: 'X' }}
              {...typeof parts.speed === 'number' ? { value: parts.speed.toFixed(2) } : parts.speed} />}
        {renderPart(parts.progress, reading, props =>
          <div className="tt-Transport" data-part="progress">
            <span className="tt-Transport segments" aria-hidden="true"
              style={{ '--fill': fraction * 100 + '%' } as CSSProperties} />
            <Value treatment="plain" om={{ unit: '%' }} {...props} value={Math.round(fraction * 100)} />
          </div>)}
        {renderPart(parts.binding, reading, props => <Binding {...props} />)}
      </div>
    </Frame>
  )
}

export default memo(Transport)
