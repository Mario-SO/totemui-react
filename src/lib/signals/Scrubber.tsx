import { memo, useRef, useState, type ComponentProps, type CSSProperties } from 'react'
import type { Edit, Interval, Owned, Part, Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import { setting } from '../internal/range.js'
import { useBindable, useFormReset, useLive, useMergedRef } from '../internal/state.js'
import { timePixel } from '../internal/timeline.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Marker, { type MarkerShape } from '../readouts/Marker.js'
import Playhead from '../readouts/Playhead.js'
import Scale, { type ScaleProps } from '../readouts/Scale.js'
import Time, { type TimeProps } from '../readouts/Time.js'
import Value from '../readouts/Value.js'
import ends from '../assets/b882325903a0bc38.svg'
import brightEnds from '../assets/96eb83fc12487985.svg'

export type ScrubberMarker = Readonly<{ time: number; shape: MarkerShape; tone?: Tone }>
export type ScrubberReading = Readonly<{
  label: string
  value: number
  duration: number
  step: number
  fraction: number
  active: boolean
  disabled: boolean
}>
export type ScrubberOM = {
  label?: Part<ScrubberReading, Owned<LabelProps, 'text'>>
  timecode?: Part<ScrubberReading, Owned<TimeProps, 'format' | 'value'>>
  markers?: Part<ScrubberReading, readonly ScrubberMarker[]>
  bufferedRange?: Part<ScrubberReading, Interval>
  scale?: Part<ScrubberReading, Owned<ScaleProps, 'min' | 'max' | 'orientation'>>
  binding?: Part<ScrubberReading, BindingProps>
}
type Native = Omit<ComponentProps<'input'>, keyof RootProps | 'type' | 'children' | 'value' |
  'defaultValue' | 'min' | 'max' | 'step' | 'disabled'>
export type ScrubberProps = Native & RootProps & Regions<ScrubberReading> & {
  label: string
  value: number
  onValueChange?: (value: number) => void
  duration: number
  step?: number
  disabled?: boolean
  om?: false | ScrubberOM
  onCommit?: (value: number, edit: Edit) => void
}

type Gesture = { start: number; pointer?: number; cancelled?: boolean }

const keys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])
const art = { '--ends': `url("${ends}")`, '--bright-ends': `url("${brightEnds}")` } as CSSProperties

function Scrubber({
  label, value, onValueChange, duration, step = 1,
  disabled = false, om, onCommit, className, style, above, below, leading, trailing, ref,
  onChange, onPointerDown, onPointerUp, onPointerCancel, onKeyDown, onKeyUp, onBlur, ...native
}: ScrubberProps) {
  const [bound, setValue, getValue] = useBindable(value, onValueChange)
  const [gesture, setGesture, getGesture] = useLive<Gesture | undefined>(undefined)
  const input = useRef<HTMLInputElement>(null)
  const attach = useMergedRef(input, ref)
  const current = setting(bound, 0, duration, step)
  const [initial] = useState(current)
  const active = !!gesture && !gesture.cancelled && !disabled
  const reading: ScrubberReading = {
    label, value: current, duration, step, fraction: current / duration, active, disabled
  }
  const parts = om || {}
  const buffer = typeof parts.bufferedRange === 'object' ? parts.bufferedRange : undefined

  useFormReset(input, () => setValue(initial))

  function pixel(time: number) {
    return timePixel(time, [0, duration], 181)
  }

  function finish(originalEvent: Event, cancel = false) {
    const edit = getGesture()
    setGesture(undefined)
    if (!edit) return
    const settled = setting(getValue(), 0, duration, step)
    if (cancel || edit.cancelled || disabled) setValue(edit.start)
    else if (settled !== edit.start) {
      onCommit?.(settled, { originalEvent, source: edit.pointer === undefined ? 'keyboard' : 'pointer' })
    }
  }

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="Scrubber" reading={reading}>
      <div className="tt-Scrubber scrubber">
        {renderPart(parts.label, reading, props => <Label {...props} text={label} />)}
        {renderPart(parts.timecode, reading, props => <Time {...props} format="elapsed" value={current} />)}
        <div className="tt-Scrubber group">
          <div className={cx('tt-Scrubber', active && 'active')} data-part="control"
            style={{ '--offset': pixel(current) + 'px' } as CSSProperties}>
            <input
              {...native} ref={attach} className="tt-Scrubber" type="range" min={0} max={duration} step={step}
              disabled={disabled} aria-label={native['aria-label'] ?? label}
              aria-valuetext={native['aria-valuetext'] ?? `${current} of ${duration} seconds`}
              value={current}
              onChange={event => {
                const edit = getGesture()
                setValue(edit?.cancelled ? edit.start : event.currentTarget.valueAsNumber)
                onChange?.(event)
              }}
              onPointerDown={event => {
                onPointerDown?.(event)
                if (!disabled && !event.defaultPrevented && event.button === 0 && !getGesture()) {
                  setGesture({ start: setting(getValue(), 0, duration, step), pointer: event.pointerId })
                }
              }}
              onPointerUp={event => {
                if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent)
                onPointerUp?.(event)
              }}
              onPointerCancel={event => {
                if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent, true)
                onPointerCancel?.(event)
              }}
              onKeyDown={event => {
                onKeyDown?.(event)
                if (disabled || event.defaultPrevented) return
                const edit = getGesture()
                if (edit && event.key === 'Escape') {
                  setValue(edit.start)
                  setGesture({ ...edit, cancelled: true })
                } else if (keys.has(event.key)) {
                  if (edit?.cancelled || edit?.pointer !== undefined) event.preventDefault()
                  else if (!edit) setGesture({ start: setting(getValue(), 0, duration, step) })
                }
              }}
              onKeyUp={event => {
                if (keys.has(event.key) && getGesture()?.pointer === undefined) finish(event.nativeEvent)
                onKeyUp?.(event)
              }}
              onBlur={event => {
                finish(event.nativeEvent)
                onBlur?.(event)
              }}
            />
            <div className="tt-Scrubber lane" aria-hidden="true">
              <span className="tt-Scrubber" data-part="rail" style={art} />
              {renderPart(parts.bufferedRange, reading, ([start, end]) =>
                <span className="tt-Scrubber" data-part="buffer"
                  style={{ left: pixel(start) + 'px', width: pixel(end) - pixel(start) + 1 + 'px' }} />)}
              {renderPart(parts.markers, reading, markers => markers.map((marker, i) =>
                marker.time >= 0 && marker.time <= duration &&
                  <span className="tt-Scrubber" data-part="marker" key={i} style={{ left: pixel(marker.time) + 'px' }}>
                    <Marker shape={marker.shape} tone={marker.tone} />
                  </span>))}
              <div className="tt-Scrubber" data-part="handle">
                <Playhead treatment="overlay" om={false} />
              </div>
            </div>
          </div>
          {renderPart(parts.scale, reading, props =>
            <Scale format={v => v === duration ? v + 's' : String(v)}
              {...props} min={0} max={duration} orientation="horizontal" />)}
        </div>
        {buffer && <Value value={buffer[1]} treatment="accent" om={{ prefix: 'BUF', unit: 's' }} />}
        {renderPart(parts.binding, reading, props => <Binding {...props} />)}
      </div>
    </Frame>
  )
}

export default memo(Scrubber)
