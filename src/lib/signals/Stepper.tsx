import { memo, useState, type ComponentProps, type KeyboardEvent, type MouseEvent } from 'react'
import type { Edit, Owned, Part, Regions, RootProps } from '../types.js'
import FormValue from '../internal/FormValue.js'
import Frame from '../internal/Frame.js'
import Glyph from '../internal/Glyph.js'
import { cx, renderPart } from '../internal/part.js'
import { setting } from '../internal/range.js'
import { useBindable } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Delta, { type DeltaProps } from '../readouts/Delta.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Value, { type ValueProps } from '../readouts/Value.js'
import Button from './Button.js'
import home from '../assets/home.svg'

export type StepperReading = Readonly<{
  label: string
  value: number
  min: number
  max: number
  step: number
  defaultValue?: number
  disabled: boolean
}>
type Caption = Owned<ValueProps, 'value'>
export type StepperOM = {
  label?: Part<StepperReading, Owned<LabelProps, 'text'>>
  limits?: Part<StepperReading, { min?: Caption; max?: Caption }>
  default?: Part<StepperReading, Caption>
  delta?: Part<StepperReading, Owned<DeltaProps, 'current'>>
  binding?: Part<StepperReading, BindingProps>
}
type Native = Omit<ComponentProps<'div'>, keyof RootProps | 'children' | 'role' | 'defaultValue'>
export type StepperProps = Native & RootProps & Regions<StepperReading> & {
  label: string
  value: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  defaultValue?: number
  format?: (value: number) => string
  /** Submit the value with a form under this name. */
  name?: string
  form?: string
  disabled?: boolean
  om?: false | StepperOM
  onCommit?: (value: number, edit: Edit) => void
}

function preventRepeat(event: KeyboardEvent) {
  if (event.repeat && event.key === 'Enter') event.preventDefault()
}

function Stepper({
  label, value, onValueChange, min = 0, max = 100, step = 1, defaultValue, format = String, name, form,
  disabled = false, om, onCommit, className, style, above, below, leading, trailing,
  ...native
}: StepperProps) {
  const [bound, setValue, getValue] = useBindable(value, onValueChange)
  const current = setting(bound, min, max, step)
  const [initial] = useState(current)
  const reading: StepperReading = { label, value: current, min, max, step, defaultValue, disabled }
  const parts = om || {}

  function change(direction: number, event: MouseEvent) {
    if (disabled || event.defaultPrevented) return
    const from = setting(getValue(), min, max, step)
    const next = setting(from + direction * step, min, max, step)
    if (from === next) return
    setValue(next)
    onCommit?.(next, { originalEvent: event.nativeEvent, source: event.detail === 0 ? 'keyboard' : 'pointer' })
  }

  function caption(prefix: string, number: number, options: Caption = {}) {
    return (
      <Value treatment="plain" om={{ prefix }} {...options} value={number}
        format={options.format ?? (() => format(number))} />
    )
  }

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="Stepper" reading={reading}>
      <div className="tt-Stepper tt--stack">
        {renderPart(parts.label, reading, props => <Label {...props} text={label} />)}
        <div {...native} className="tt-Stepper" role="group" data-part="control"
          aria-label={native['aria-label'] ?? label}>
          <Button action="-" aria-label={`Decrease ${label}`} disabled={disabled || current <= min}
            onKeyDown={preventRepeat} onClick={event => change(-1, event)} />
          <div className={cx('tt-Stepper', disabled && 'tt--disabled')} aria-live="polite">
            <Value value={format(current)} />
          </div>
          <Button action="+" aria-label={`Increase ${label}`} disabled={disabled || current >= max}
            onKeyDown={preventRepeat} onClick={event => change(1, event)} />
        </div>
        {name && <FormValue name={name} form={form} value={current} disabled={disabled} onReset={() => setValue(initial)} />}
        {renderPart(parts.limits, reading, props =>
          <div className="tt-Stepper" data-part="limits">
            {caption('MIN', min, props.min)}
            {caption('MAX', max, props.max)}
          </div>)}
        {typeof parts.default === 'function' ? parts.default(reading)
          : parts.default && defaultValue !== undefined &&
            <div className="tt-Stepper" data-part="default">
              <Glyph src={home} width={7} height={7} color="var(--tt-pink)" />
              {caption('DEFAULT', defaultValue, parts.default === true ? {} : parts.default)}
            </div>}
        {renderPart(parts.delta, reading, props => <Delta {...props} current={current} />)}
        {renderPart(parts.binding, reading, props => <Binding {...props} />)}
      </div>
    </Frame>
  )
}

export default memo(Stepper)
