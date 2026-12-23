import { memo, useRef, useState, type ComponentProps, type CSSProperties, type PointerEvent } from 'react'
import type { Curve, Edit, Orientation, Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import { fine, fromFraction, nudge, pixels, setting, toFraction } from '../internal/range.js'
import { useBindable, useFormReset, useLive, useMergedRef } from '../internal/state.js'
import { useWheel } from '../internal/wheel.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Delta, { type DeltaProps } from '../readouts/Delta.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Meter, { type MeterProps } from '../readouts/Meter.js'
import Scale, { type ScaleProps } from '../readouts/Scale.js'
import Sparkline, { type SparklineProps } from '../readouts/Sparkline.js'
import Value, { type ValueProps } from '../readouts/Value.js'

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
  scale?: Part<FaderReading, Owned<ScaleProps, 'min' | 'max' | 'orientation' | 'curve'>>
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
  /** Double-click, or press Delete, to return here. */
  defaultValue?: number
  curve?: Curve
  /** Scroll over the control to change it. This holds the page still, so it is off by default. */
  wheel?: boolean
  /** Travel in whole pixels. */
  length?: number
  disabled?: boolean
  orientation?: Orientation
  om?: false | FaderOM
  onCommit?: (value: number, edit: Edit) => void
}

// `origin` is the pixel that stands for the start of the travel. Fine drags carry it along with the pointer.
type Gesture = { start: number; source: 'pointer' | 'keyboard' | 'wheel'; pointer?: number; origin?: number; last?: number; cancelled?: boolean }

const keys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])
// Steps along a log curve. The browser handles a linear one.
const strides: Record<string, number> = {
  ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10
}
const diamond = (radius: number) => {
  let path = ''
  for (let y = -radius; y <= radius; y++) {
    const half = radius - Math.abs(y)
    path += `M${7 - half} ${7 + y}h${2 * half + 1}v1h${-2 * half - 1}Z`
  }
  return path
}
const paths = { body: diamond(6), cut: diamond(3), largeBody: diamond(7), largeCut: diamond(4) }

/** Edit the native input, so that forms and `onChange` hear about it. */
function write(input: HTMLInputElement, value: number) {
  const before = input.value
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(value))
  if (input.value !== before) input.dispatchEvent(new Event('input', { bubbles: true }))
}

function Fader({
  label, value, onValueChange, min = 0, max = 100, step = 1, defaultValue, curve = 'linear', wheel = false,
  length = 181, orientation = 'horizontal', disabled = false, om, onCommit, className, style, above, below, leading, trailing, ref,
  onChange, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture, onDoubleClick, onKeyDown, onKeyUp, onBlur, ...native
}: FaderProps) {
  const [bound, setValue, getValue] = useBindable(value, onValueChange)
  const [gesture, setGesture, getGesture] = useLive<Gesture | undefined>(undefined)
  const input = useRef<HTMLInputElement>(null)
  const attach = useMergedRef(input, ref)
  const current = setting(bound, min, max, step)
  const [initial] = useState(current)
  const active = !!gesture && !gesture.cancelled && !disabled
  const vertical = orientation === 'vertical'
  const travel = pixels(length, 24)
  const fraction = toFraction(current, min, max, curve)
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
      onCommit?.(settled, { originalEvent, source: edit.source })
    }
  }

  function live() {
    return setting(getValue(), min, max, step)
  }

  /** Pixels from the low end of the travel, whatever the zoom. */
  function along(event: PointerEvent<HTMLInputElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    return vertical ? travel - 0.5 - (event.clientY - box.top) * travel / box.height
      : (event.clientX - box.left) * travel / box.width - 0.5
  }

  function drag(event: PointerEvent<HTMLInputElement>) {
    const edit = getGesture()
    if (disabled || !edit || edit.cancelled || edit.pointer !== event.pointerId) return
    const pixel = along(event)
    const origin = edit.origin! + (event.shiftKey ? (pixel - edit.last!) * (1 - fine) : 0)
    setGesture({ ...edit, origin, last: pixel })
    const place = Math.max(0, Math.min(1, (pixel - origin) / (travel - 1)))
    write(event.currentTarget, setting(fromFraction(place, min, max, curve), min, max, step))
  }

  function restore(originalEvent: Event, source: 'pointer' | 'keyboard') {
    if (disabled || defaultValue === undefined || getGesture()) return
    setGesture({ start: live(), source })
    write(input.current!, setting(defaultValue, min, max, step))
    finish(originalEvent)
  }

  useWheel(input, wheel && !disabled, count => {
    const edit = getGesture()
    if (edit && edit.source !== 'wheel') return
    if (!edit) setGesture({ start: live(), source: 'wheel' })
    write(input.current!, nudge(live(), count, min, max, step, curve))
  }, event => { if (getGesture()?.source === 'wheel') finish(event) })

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="Fader" reading={reading}>
      <div className={cx('tt-Fader tt--fader', vertical && 'tt--vertical')} style={{ '--rail': travel + 'px' } as CSSProperties}>
        {renderPart(parts.label, reading, props => <Label {...props} text={label} />)}
        {renderPart(parts.value, reading, props => <Value {...props} value={current} />)}
        {renderPart(parts.binding, reading, props => <Binding {...props} />)}
        <div className="tt-Fader tt--group">
          <span className={cx('tt-Fader', active && 'tt--active')} data-part="control"
            style={{ '--offset': Math.round((travel - 1) * fraction) + 'px' } as CSSProperties}>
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
                if (disabled || event.defaultPrevented || event.button !== 0) return
                // The browser's own drag knows nothing of curves or fine steps.
                event.preventDefault()
                const edit = getGesture()
                if (edit?.pointer !== undefined) return
                if (edit) finish(event.nativeEvent)
                const node = event.currentTarget
                node.focus({ preventScroll: true })
                node.setPointerCapture(event.pointerId)
                const pixel = along(event)
                setGesture({
                  start: live(), source: 'pointer', pointer: event.pointerId, last: pixel,
                  origin: event.shiftKey ? pixel - fraction * (travel - 1) : 0
                })
                drag(event)
              }}
              onPointerMove={event => {
                onPointerMove?.(event)
                drag(event)
              }}
              onPointerUp={event => {
                if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent)
                onPointerUp?.(event)
              }}
              onPointerCancel={event => {
                if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent, true)
                onPointerCancel?.(event)
              }}
              onLostPointerCapture={event => {
                if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent, true)
                onLostPointerCapture?.(event)
              }}
              onDoubleClick={event => {
                onDoubleClick?.(event)
                if (!event.defaultPrevented) restore(event.nativeEvent, 'pointer')
              }}
              onKeyDown={event => {
                onKeyDown?.(event)
                if (disabled || event.defaultPrevented) return
                const edit = getGesture()
                if (edit && event.key === 'Escape') {
                  setValue(edit.start)
                  setGesture({ ...edit, cancelled: true })
                } else if (event.key === 'Delete' || event.key === 'Backspace') {
                  restore(event.nativeEvent, 'keyboard')
                } else if (keys.has(event.key)) {
                  if (edit?.cancelled || edit?.pointer !== undefined) event.preventDefault()
                  else {
                    if (edit?.source === 'wheel') finish(event.nativeEvent)
                    if (edit?.source !== 'keyboard') setGesture({ start: live(), source: 'keyboard' })
                    const count = curve === 'log' ? strides[event.key] : undefined
                    if (count === undefined) return
                    event.preventDefault()
                    write(event.currentTarget, nudge(live(), count, min, max, step, curve))
                  }
                }
              }}
              onKeyUp={event => {
                if (keys.has(event.key) && getGesture()?.source === 'keyboard') finish(event.nativeEvent)
                onKeyUp?.(event)
              }}
              onBlur={event => {
                finish(event.nativeEvent)
                onBlur?.(event)
              }}
            />
            <span className="tt-Fader" data-part="rail" aria-hidden="true" />
            <svg className="tt-Fader" data-part="handle" width="15" height="15" aria-hidden="true" shapeRendering="crispEdges">
              <path className="tt-Fader" d={vertical ? 'M7 0h1v15h-1Z' : 'M0 7h15v1h-15Z'} fill="currentColor" />
              <path className="tt-Fader tt--body" d={paths.body} />
              <path className="tt-Fader tt--large" d={paths.largeBody} />
              <path className="tt-Fader tt--cut" d={paths.cut} fill="var(--tt-ink)" />
              <path className="tt-Fader tt--large tt--cut" d={paths.largeCut} fill="var(--tt-ink)" />
              <path className="tt-Fader tt--cut" d={vertical ? 'M6 7h3v1h-3Z' : 'M7 6h1v3h-1Z'} fill="var(--tt-pink)" />
            </svg>
          </span>
          {renderPart(parts.scale, reading, props =>
            <Scale length={travel} {...props} min={min} max={max} orientation={orientation} curve={curve} />)}
        </div>

        {renderPart(parts.history, reading, props =>
          <Sparkline width={vertical ? undefined : travel - 16} {...props} om={props.om === false ? false : {
            ...props.om, latest: props.om?.latest ?? false
          }} />)}
        {renderPart(parts.meter, reading, props =>
          <div className="tt-Fader" data-part="output">
            <Label text="OUT" tone="muted" />
            <Meter length={vertical ? undefined : travel} {...props} om={props.om === false ? false : { ...props.om, scale: props.om?.scale ?? false }} />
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
