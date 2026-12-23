import { memo, useState, type ComponentProps, type CSSProperties, type MouseEvent } from 'react'
import type { Edit, Owned, Part, Region, Regions, RootProps } from '../types.js'
import FormValue from '../internal/FormValue.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import { useBindable } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Live, { type LiveProps } from '../readouts/Live.js'
import StateLamp, { type StateLampProps } from '../readouts/StateLamp.js'
import Time, { type TimeProps } from '../readouts/Time.js'
import contact from '../assets/contact.svg'

export type SwitchReading = Readonly<{ label: string; checked: boolean; disabled: boolean }>
type Detail = false | Region<SwitchReading>
export type SwitchOM = {
  label?: Part<SwitchReading, Owned<LabelProps, 'text'>>
  binding?: Part<SwitchReading, BindingProps>
  state?: Part<SwitchReading, Owned<StateLampProps, 'state'>>
  activity?: Part<SwitchReading, LiveProps>
  effect?: Detail | string | LabelProps
  lastChange?: Part<SwitchReading, TimeProps>
}
type Native = Omit<ComponentProps<'button'>, keyof RootProps | 'children' | 'type' | 'disabled' | 'role' | 'aria-checked' | 'name' | 'form' | 'value'>
export type SwitchProps = Native & RootProps & Regions<SwitchReading> & {
  label: string
  checked: boolean
  onCheckedChange?: (checked: boolean) => void
  /** Submit with a form under this name, only while on. */
  name?: string
  form?: string
  /** The submitted value. */
  value?: string
  disabled?: boolean
  om?: false | SwitchOM
  onCommit?: (checked: boolean, edit: Edit) => void
}

const art = { '--contact': `url("${contact}")` } as CSSProperties

function Switch({
  label, checked, onCheckedChange, name, form, value = 'on', disabled = false, om, onCommit, onClick,
  className, style, above, below, leading, trailing, ...native
}: SwitchProps) {
  const [current, setChecked, getChecked] = useBindable(checked, onCheckedChange)
  const [initial] = useState(current)
  const reading: SwitchReading = { label, checked: current, disabled }
  const parts = om || {}

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event)
    if (disabled || event.defaultPrevented) return
    const next = !getChecked()
    setChecked(next)
    onCommit?.(next, { source: event.detail ? 'pointer' : 'keyboard', originalEvent: event.nativeEvent })
  }

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="Switch" reading={reading}>
      <div className="tt-Switch tt--stack">
        <div className="tt-Switch tt--row">
          <label className="tt-Switch">
            {parts.label &&
              <div className="tt-Switch" data-part="label">
                {renderPart(parts.label, reading, props => <Label {...props} text={label} />)}
              </div>}
            <button {...native} className="tt-Switch" type="button" role="switch" data-part="control"
              aria-label={native['aria-label'] ?? label} aria-checked={current} disabled={disabled} onClick={toggle}
              style={art}>
              <span className="tt-Switch" data-part="contact" />
              <span className="tt-Switch tt--input" />
              <span className="tt-Switch tt--output" />
              <span className="tt-Switch tt--hint" />
            </button>
          </label>
          {name && <FormValue name={name} form={form} value={current ? value : undefined} disabled={disabled}
            onReset={() => setChecked(initial)} />}
          {parts.binding &&
            <div className="tt-Switch" data-part="binding">
              {renderPart(parts.binding, reading, props => <Binding {...props} />)}
            </div>}
          {parts.state &&
            <div className="tt-Switch" data-part="state">
              {renderPart(parts.state, reading, props => <StateLamp {...props} state={current ? 'on' : 'off'} />)}
            </div>}
        </div>
        {renderPart(parts.activity, reading, props => <Live {...props} />)}
        {typeof parts.effect === 'function' ? parts.effect(reading)
          : typeof parts.effect === 'string' ? <Label tone="muted" text={parts.effect} />
          : parts.effect && <Label tone="muted" {...parts.effect} />}
        {renderPart(parts.lastChange, reading, props =>
          <div className="tt-Switch" data-part="last-change"><Label text="CHANGED" tone="muted" /><Time {...props} /></div>)}
      </div>
    </Frame>
  )
}

export default memo(Switch)
