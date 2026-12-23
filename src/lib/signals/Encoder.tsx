import { memo, type ComponentProps, type CSSProperties } from 'react'
import type { Edit, Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import { setting } from '../internal/range.js'
import { useBindable, useIsomorphicLayoutEffect, useLive } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Delta, { type DeltaProps } from '../readouts/Delta.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Value, { type ValueProps } from '../readouts/Value.js'
import rotor from '../assets/3d43cb9d16488871.svg'
import hover from '../assets/b10374f22624d60c.svg'
import pressed from '../assets/51bee2a1b314e556.svg'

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
type Native = Omit<ComponentProps<'div'>, keyof RootProps | 'children' | 'role' |
  'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow' | 'aria-disabled'>
export type EncoderProps = Native & RootProps & Regions<EncoderReading> & {
  label: string
  value: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  sensitivity?: number
  disabled?: boolean
  om?: false | EncoderOM
  onCommit?: (value: number, edit: Edit) => void
}

type Drag = { id: number; target: HTMLDivElement; origin: number }
type Gesture = { start: number; drag?: Drag }

const art = {
  '--idle': `url("${rotor}")`, '--hover': `url("${hover}")`, '--pressed': `url("${pressed}")`
} as CSSProperties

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
  disabled = false, om, onCommit, className, style, above, below, leading, trailing,
  onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture,
  onKeyDown, onKeyUp, onBlur, ...native
}: EncoderProps) {
  if (!Number.isFinite(sensitivity) || sensitivity <= 0) {
    throw new RangeError('Encoder requires a positive finite sensitivity')
  }
  const [bound, setValue, getValue] = useBindable(value, onValueChange)
  const [gesture, setGesture, getGesture] = useLive<Gesture | undefined>(undefined)
  const current = setting(bound, min, max, step)
  const active = !!gesture && !disabled
  const fraction = (current - min) / (max - min)
  const mark = indicator(fraction)
  const reading: EncoderReading = { label, value: current, min, max, step, fraction, active, disabled }
  const parts = om || {}

  function live() {
    return setting(getValue(), min, max, step)
  }

  function target(key: string) {
    switch (key) {
      case 'ArrowLeft': case 'ArrowDown': return live() - step
      case 'ArrowRight': case 'ArrowUp': return live() + step
      case 'PageUp': return live() + 10 * step
      case 'PageDown': return live() - 10 * step
      case 'Home': return min
      case 'End': return max
    }
  }

  // Without an event, the edit is cancelled.
  function finish(originalEvent?: Event) {
    const edit = getGesture()
    if (!edit) return
    const { start, drag } = edit
    setGesture(undefined)
    if (drag?.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
    const settled = live()
    if (!originalEvent || disabled) setValue(start)
    else if (settled !== start) {
      onCommit?.(settled, { originalEvent, source: drag ? 'pointer' : 'keyboard' })
    }
  }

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
      <div className="tt-Encoder encoder">
        {renderPart(parts.label, reading, props => <Label {...props} text={label} />)}

        <div {...native} className={cx('tt-Encoder', active && 'active')} data-part="control" role="slider"
          tabIndex={disabled ? -1 : native.tabIndex ?? 0}
          aria-label={native['aria-label'] ?? label}
          aria-disabled={disabled} aria-valuemin={min} aria-valuemax={max} aria-valuenow={current}
          style={art}
          onPointerDown={event => {
            onPointerDown?.(event)
            if (disabled || event.defaultPrevented || event.button !== 0 || getGesture()) return
            const target = event.currentTarget
            target.focus({ preventScroll: true })
            target.setPointerCapture(event.pointerId)
            setGesture({
              start: live(),
              drag: { id: event.pointerId, target, origin: event.clientX - event.clientY }
            })
          }}
          onPointerMove={event => {
            onPointerMove?.(event)
            const edit = getGesture()
            if (disabled || event.defaultPrevented || edit?.drag?.id !== event.pointerId) return
            const pixels = event.clientX - event.clientY - edit.drag.origin
            setValue(setting(edit.start + Math.trunc(pixels / sensitivity) * step, min, max, step))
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
          onKeyDown={event => {
            onKeyDown?.(event)
            if (disabled || event.defaultPrevented) return
            const edit = getGesture()
            if (event.key === 'Escape' && edit) {
              event.preventDefault()
              finish()
              return
            }
            const next = target(event.key)
            if (next === undefined) return
            event.preventDefault()
            if (edit?.drag) return
            if (!edit) setGesture({ start: live() })
            setValue(setting(next, min, max, step))
          }}
          onKeyUp={event => {
            if (!getGesture()?.drag && target(event.key) !== undefined) finish(event.nativeEvent)
            onKeyUp?.(event)
          }}
          onBlur={event => {
            finish(getGesture()?.drag ? undefined : event.nativeEvent)
            onBlur?.(event)
          }}
        >
          <svg className="tt-Encoder" data-part="rotor" width="44" height="44" aria-hidden="true">
            {Math.abs(fraction - 0.72) > 1e-12 && <>
              {/* Cover the baked MIX index inside the cap, keeping the pixel rim stationary. */}
              <rect className="tt-Encoder" x="22" y="10" width="18" height="12" fill="var(--cap)" />
              <path className="tt-Encoder" d={mark.path} fill="var(--tt-pink)" />
              <rect className="tt-Encoder" x={mark.x} y={mark.y} width="4" height="4" fill="currentColor" />
            </>}
          </svg>
        </div>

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
