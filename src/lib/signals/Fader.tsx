import { memo, useRef, useState, type ComponentProps, type CSSProperties } from 'react'
import type { Edit, Orientation, Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import { setting } from '../internal/range.js'
import { useBindable, useFormReset, useLive, useMergedRef } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Delta, { type DeltaProps } from '../readouts/Delta.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Meter, { type MeterProps } from '../readouts/Meter.js'
import Scale, { type ScaleProps } from '../readouts/Scale.js'
import Sparkline, { type SparklineProps } from '../readouts/Sparkline.js'
import Value, { type ValueProps } from '../readouts/Value.js'
import horizontal from '../assets/446ffa074288f18a.svg'
import horizontalHover from '../assets/53e9f1d8eaeaaac7.svg'
import horizontalFocus from '../assets/2d19869bce82fd01.svg'
import horizontalActive from '../assets/70208a33320c06fe.svg'
import horizontalDisabled from '../assets/cf8adb8d4a93d1a2.svg'
import upright from '../assets/52afd5ad3de821e2.svg'
import uprightHover from '../assets/db8decfb6897bcc7.svg'
import uprightFocus from '../assets/562e339ece3546c3.svg'
import uprightActive from '../assets/f66428b4ae402695.svg'
import uprightDisabled from '../assets/7a04b30e970e5d08.svg'

export type FaderReading = Readonly<{
  label: string
  value: number
  min: number
  max: number
  step: number
  fraction: number
  orientation: Orientation
  active: boolean
  disabled: boolean
}>
export type FaderOM = {
  label?: Part<FaderReading, Owned<LabelProps, 'text'>>
  value?: Part<FaderReading, Owned<ValueProps, 'value'>>
  scale?: Part<FaderReading, Owned<ScaleProps, 'min' | 'max' | 'orientation'>>
  meter?: Part<FaderReading, MeterProps>
  peak?: Part<FaderReading, number>
  delta?: Part<FaderReading, Owned<DeltaProps, 'current'>>
  history?: Part<FaderReading, SparklineProps>
  binding?: Part<FaderReading, BindingProps>
}
type Native = Omit<ComponentProps<'input'>, keyof RootProps | 'type' | 'children' | 'value' |
  'defaultValue' | 'min' | 'max' | 'step' | 'disabled'>
export type FaderProps = Native & RootProps & Regions<FaderReading> & {
  label: string
  value: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  orientation?: Orientation
  om?: false | FaderOM
  onCommit?: (value: number, edit: Edit) => void
}

type Gesture = { start: number; pointer?: number; cancelled?: boolean }

const keys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])
const art = {
  horizontal: artVariables(horizontal, horizontalHover, horizontalFocus, horizontalActive, horizontalDisabled),
  vertical: artVariables(upright, uprightHover, uprightFocus, uprightActive, uprightDisabled)
}

function artVariables(idle: string, hover: string, focus: string, active: string, disabled: string) {
  return {
    '--idle': `url("${idle}")`, '--hover': `url("${hover}")`, '--focus': `url("${focus}")`,
    '--active': `url("${active}")`, '--disabled': `url("${disabled}")`
  }
}

function Fader({
  label, value, onValueChange, min = 0, max = 100, step = 1, orientation = 'horizontal',
  disabled = false, om, onCommit, className, style, above, below, leading, trailing, ref,
  onChange, onPointerDown, onPointerUp, onPointerCancel, onKeyDown, onKeyUp, onBlur, ...native
}: FaderProps) {
  const [bound, setValue, getValue] = useBindable(value, onValueChange)
  const [gesture, setGesture, getGesture] = useLive<Gesture | undefined>(undefined)
  const input = useRef<HTMLInputElement>(null)
  const attach = useMergedRef(input, ref)
  const current = setting(bound, min, max, step)
  const [initial] = useState(current)
  const active = !!gesture && !gesture.cancelled && !disabled
  const vertical = orientation === 'vertical'
  const fraction = (current - min) / (max - min)
  const reading: FaderReading = { label, value: current, min, max, step, fraction, orientation, active, disabled }
  const parts = om || {}
  const unit = typeof parts.value === 'object' && parts.value.om && parts.value.om.unit

  useFormReset(input, () => setValue(initial))

  function finish(originalEvent: Event, cancel = false) {
    const edit = getGesture()
    setGesture(undefined)
    if (!edit) return
    const settled = setting(getValue(), min, max, step)
    if (cancel || edit.cancelled || disabled) setValue(edit.start)
    else if (settled !== edit.start) {
      onCommit?.(settled, { originalEvent, source: edit.pointer === undefined ? 'keyboard' : 'pointer' })
    }
  }

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="Fader" reading={reading}>
      <div className={cx('tt-Fader fader', vertical && 'vertical')}>
        {renderPart(parts.label, reading, props => <Label {...props} text={label} />)}
        {renderPart(parts.value, reading, props => <Value {...props} value={current} />)}
        {renderPart(parts.binding, reading, props => <Binding {...props} />)}
        <div className="tt-Fader group">
          <span className={cx('tt-Fader', active && 'active')} data-part="control"
            style={{ '--offset': Math.round(180 * fraction) + 'px', ...art[orientation] } as CSSProperties}>
            <input
              {...native} ref={attach} className="tt-Fader" type="range" min={min} max={max} step={step}
              disabled={disabled} aria-label={native['aria-label'] ?? label} aria-orientation={orientation}
              value={current}
              onChange={event => {
                const edit = getGesture()
                setValue(edit?.cancelled ? edit.start : event.currentTarget.valueAsNumber)
                onChange?.(event)
              }}
              onPointerDown={event => {
                onPointerDown?.(event)
                if (!disabled && !event.defaultPrevented && event.button === 0 && !getGesture()) {
                  setGesture({ start: setting(getValue(), min, max, step), pointer: event.pointerId })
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
                  else if (!edit) setGesture({ start: setting(getValue(), min, max, step) })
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
            <span className="tt-Fader" data-part="rail" aria-hidden="true" />
            <span className="tt-Fader" data-part="handle" aria-hidden="true" />
          </span>
          {renderPart(parts.scale, reading, props =>
            <Scale {...props} min={min} max={max} orientation={orientation} />)}
        </div>

        {renderPart(parts.history, reading, props =>
          <Sparkline {...props} om={props.om === false ? false : {
            ...props.om, latest: props.om?.latest ?? false
          }} />)}
        {renderPart(parts.meter, reading, props =>
          <div className="tt-Fader" data-part="output">
            <Label text="OUT" tone="muted" />
            <Meter {...props} om={props.om === false ? false : { ...props.om, scale: props.om?.scale ?? false }} />
          </div>)}
        {typeof parts.peak === 'function' ? parts.peak(reading)
          : typeof parts.peak === 'number' &&
            <Value value={parts.peak} treatment="plain" om={{ prefix: 'PEAK', unit: typeof unit === 'string' ? unit : false }} />}
        {renderPart(parts.delta, reading, props => <Delta {...props} current={current} />)}
      </div>
    </Frame>
  )
}

export default memo(Fader)
