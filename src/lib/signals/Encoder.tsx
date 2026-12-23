import { memo, useRef, useState, type ComponentProps } from 'react'
import type { Curve, Edit, Owned, Part, Regions, RootProps } from '../types.js'
import FormValue from '../internal/FormValue.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import { fine, nudge, setting, toFraction } from '../internal/range.js'
import { useBindable, useIsomorphicLayoutEffect, useLive, useMergedRef } from '../internal/state.js'
import { useWheel } from '../internal/wheel.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Delta, { type DeltaProps } from '../readouts/Delta.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Value, { type ValueProps } from '../readouts/Value.js'

export type EncoderReading = Readonly<{
  label: string
  value: number
  min: number
  max: number
  step: number
  fraction: number
  active: boolean
  disabled: boolean
}>
type Display = Owned<ValueProps, 'value'>
export type EncoderOM = {
  label?: Part<EncoderReading, Owned<LabelProps, 'text'>>
  value?: Part<EncoderReading, Display>
  secondaryValue?: Part<EncoderReading, ValueProps | number>
  limits?: Part<EncoderReading, Display>
  step?: Part<EncoderReading, Display>
  delta?: Part<EncoderReading, Owned<DeltaProps, 'current'>>
  binding?: Part<EncoderReading, BindingProps>
}
type Native = Omit<ComponentProps<'div'>, keyof RootProps | 'children' | 'role' | 'defaultValue' |
  'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow' | 'aria-disabled'>
export type EncoderProps = Native & RootProps & Regions<EncoderReading> & {
  label: string
  value: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  sensitivity?: number
  /** Double-click, or press Delete, to return here. */
  defaultValue?: number
  curve?: Curve
  /** Scroll over the control to change it. This holds the page still, so it is off by default. */
  wheel?: boolean
  /** Submit the value with a form under this name. */
  name?: string
  form?: string
  disabled?: boolean
  om?: false | EncoderOM
  onCommit?: (value: number, edit: Edit) => void
}

type Drag = { id: number; target: HTMLDivElement; origin: number; last: number }
type Gesture = { start: number; source: 'pointer' | 'keyboard' | 'wheel'; drag?: Drag }

const rim = 'M14 0h16v2h4v2h4v4h2v2h2v4h2v16h-2v4h-2v2h-2v4h-4v2h-4v2h-16v-2h-4v-2h-4v-4h-2v-2h-2v-4h-2v-16h2v-4h2v-2h2v-4h4v-2h4Z'
const cap = 'M14 2h16v2h4v2h2v4h4v4h2v16h-2v4h-4v4h-2v2h-4v2h-16v-2h-4v-2h-2v-4h-4v-4h-2v-16h2v-4h4v-4h2v-2h4Z'

// Sample the 270° sweep in the same 2px blocks as the original indicator.
function indicator(fraction: number) {
  const angle = (fraction - 0.5) * 1.5 * Math.PI
  const x = Math.round(19 * Math.sin(angle))
  const y = Math.round(-19 * Math.cos(angle))
  const length = Math.max(Math.abs(x), Math.abs(y))
  let path = ''
  for (let i = 1; i <= length; i++) {
    path += `M${21 + Math.round(x * i / length)} ${21 + Math.round(y * i / length)}h2v2h-2Z`
  }
  return { path, x: 20 + x, y: 20 + y }
}

function detail(options: Display, prefix: string, number: number) {
  return <Value treatment="plain" {...options} value={number}
    om={options.om === false ? false : { prefix, ...options.om }} />
}

function Encoder({
  label, value, onValueChange, min = 0, max = 100, step = 1, sensitivity = 4,
  defaultValue, curve = 'linear', wheel = false, name, form, disabled = false, om, onCommit, className, style, above, below, leading, trailing,
  onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture,
  onDoubleClick, onKeyDown, onKeyUp, onBlur, ref, ...native
}: EncoderProps) {
  if (!Number.isFinite(sensitivity) || sensitivity <= 0) {
    throw new RangeError('Encoder requires a positive finite sensitivity')
  }
  const [bound, setValue, getValue] = useBindable(value, onValueChange)
  const [gesture, setGesture, getGesture] = useLive<Gesture | undefined>(undefined)
  const current = setting(bound, min, max, step)
  const [initial] = useState(current)
  const control = useRef<HTMLDivElement>(null)
  const attach = useMergedRef(control, ref)
  const active = !!gesture && !disabled
  const fraction = toFraction(current, min, max, curve)
  const mark = indicator(fraction)
  const reading: EncoderReading = { label, value: current, min, max, step, fraction, active, disabled }
  const parts = om || {}

  function live() {
    return setting(getValue(), min, max, step)
  }

  function target(key: string) {
    switch (key) {
      case 'ArrowLeft': case 'ArrowDown': return nudge(live(), -1, min, max, step, curve)
      case 'ArrowRight': case 'ArrowUp': return nudge(live(), 1, min, max, step, curve)
      case 'PageUp': return nudge(live(), 10, min, max, step, curve)
      case 'PageDown': return nudge(live(), -10, min, max, step, curve)
      case 'Home': return min
      case 'End': return max
    }
  }

  // Without an event, the edit is cancelled.
  function finish(originalEvent?: Event) {
    const edit = getGesture()
    if (!edit) return
    const { start, drag, source } = edit
    setGesture(undefined)
    if (drag?.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
    const settled = live()
    if (!originalEvent || disabled) setValue(start)
    else if (settled !== start) {
      onCommit?.(settled, { originalEvent, source })
    }
  }

  function restore(originalEvent: Event, source: 'pointer' | 'keyboard') {
    if (disabled || defaultValue === undefined || getGesture()) return
    setGesture({ start: live(), source })
    setValue(setting(defaultValue, min, max, step))
    finish(originalEvent)
  }

  useWheel(control, wheel && !disabled, count => {
    const edit = getGesture()
    if (edit && edit.source !== 'wheel') return
    if (!edit) setGesture({ start: live(), source: 'wheel' })
    setValue(nudge(live(), count, min, max, step, curve))
  }, event => { if (getGesture()?.source === 'wheel') finish(event) })

  useIsomorphicLayoutEffect(() => {
    const edit = getGesture()
    if (!disabled || !edit) return
    const { start, drag } = edit
    setGesture(undefined)
    if (drag?.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
    setValue(start)
  }, [disabled, getGesture, setGesture, setValue])

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="Encoder" reading={reading}>
      <div className="tt-Encoder tt--encoder">
        {renderPart(parts.label, reading, props => <Label {...props} text={label} />)}

        <div {...native} ref={attach} className={cx('tt-Encoder', active && 'tt--active')} data-part="control" role="slider"
          tabIndex={disabled ? -1 : native.tabIndex ?? 0}
          aria-label={native['aria-label'] ?? label}
          aria-disabled={disabled} aria-valuemin={min} aria-valuemax={max} aria-valuenow={current}
          onPointerDown={event => {
            onPointerDown?.(event)
            if (disabled || event.defaultPrevented || event.button !== 0 || getGesture()?.drag) return
            if (getGesture()) finish(event.nativeEvent)
            const target = event.currentTarget
            target.focus({ preventScroll: true })
            target.setPointerCapture(event.pointerId)
            setGesture({
              start: live(), source: 'pointer',
              drag: { id: event.pointerId, target, origin: event.clientX - event.clientY, last: event.clientX - event.clientY }
            })
          }}
          onPointerMove={event => {
            onPointerMove?.(event)
            const edit = getGesture()
            if (disabled || event.defaultPrevented || edit?.drag?.id !== event.pointerId) return
            const last = event.clientX - event.clientY
            const origin = edit.drag.origin + (event.shiftKey ? (last - edit.drag.last) * (1 - fine) : 0)
            setGesture({ ...edit, drag: { ...edit.drag, origin, last } })
            setValue(nudge(edit.start, Math.trunc((last - origin) / sensitivity), min, max, step, curve))
          }}
          onPointerUp={event => {
            if (getGesture()?.drag?.id === event.pointerId) finish(event.nativeEvent)
            onPointerUp?.(event)
          }}
          onPointerCancel={event => {
            if (getGesture()?.drag?.id === event.pointerId) finish()
            onPointerCancel?.(event)
          }}
          onLostPointerCapture={event => {
            if (getGesture()?.drag?.id === event.pointerId) finish()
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
            if (event.key === 'Escape' && edit) {
              event.preventDefault()
              finish()
              return
            }
            if (event.key === 'Delete' || event.key === 'Backspace') {
              restore(event.nativeEvent, 'keyboard')
              return
            }
            const next = target(event.key)
            if (next === undefined) return
            event.preventDefault()
            if (edit?.drag) return
            if (edit?.source === 'wheel') finish(event.nativeEvent)
            if (edit?.source !== 'keyboard') setGesture({ start: live(), source: 'keyboard' })
            setValue(next)
          }}
          onKeyUp={event => {
            if (getGesture()?.source === 'keyboard' && target(event.key) !== undefined) finish(event.nativeEvent)
            onKeyUp?.(event)
          }}
          onBlur={event => {
            finish(getGesture()?.drag ? undefined : event.nativeEvent)
            onBlur?.(event)
          }}
        >
          <svg className="tt-Encoder" data-part="rotor" width="44" height="44" aria-hidden="true" shapeRendering="crispEdges">
            <path className="tt-Encoder" d={rim} fill="var(--rim)" />
            <path className="tt-Encoder" d={cap} fill="var(--cap)" />
            <path className="tt-Encoder" d={mark.path} fill="var(--tt-pink)" />
            <rect className="tt-Encoder" x={mark.x} y={mark.y} width="4" height="4" fill="currentColor" />
          </svg>
        </div>
        {name && <FormValue name={name} form={form} value={current} disabled={disabled} onReset={() => setValue(initial)} />}

        {renderPart(parts.value, reading, props => <Value {...props} value={current} />)}
        {typeof parts.secondaryValue === 'number' ? <Value treatment="plain" value={parts.secondaryValue} />
          : renderPart(parts.secondaryValue, reading, props => <Value treatment="plain" {...props} />)}
        {renderPart(parts.limits, reading, props =>
          <div className="tt-Encoder" data-part="limits">
            {detail(props, 'MIN', min)}
            {detail(props, 'MAX', max)}
          </div>)}
        {renderPart(parts.step, reading, props => detail(props, 'STEP', step))}
        {renderPart(parts.delta, reading, props => <Delta {...props} current={current} />)}
        {renderPart(parts.binding, reading, props => <Binding {...props} />)}
      </div>
    </Frame>
  )
}

export default memo(Encoder)
