import { memo, type ComponentProps, type CSSProperties, type MouseEvent } from 'react'
import type { Edit, Owned, Part, Region, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import { useBindable } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Live, { type LiveProps } from '../readouts/Live.js'
import StateLamp, { type StateLampProps } from '../readouts/StateLamp.js'
import Time, { type TimeProps } from '../readouts/Time.js'
import contact from '../assets/16b0b14303b51fc1.svg'
import hoverContact from '../assets/9a71016ac14c09c8.svg'
import activeContact from '../assets/1b111d24fe5b9e87.svg'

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
type Native = Omit<ComponentProps<'button'>, keyof RootProps | 'children' | 'type' | 'disabled' | 'role' | 'aria-checked'>
export type SwitchProps = Native & RootProps & Regions<SwitchReading> & {
  label: string
  checked: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  om?: false | SwitchOM
  onCommit?: (checked: boolean, edit: Edit) => void
}

const art = {
  '--contact': `url("${contact}")`,
  '--hover-contact': `url("${hoverContact}")`,
  '--active-contact': `url("${activeContact}")`
} as CSSProperties

function Switch({
  label, checked, onCheckedChange, disabled = false, om, onCommit, onClick,
  className, style, above, below, leading, trailing, ...native
}: SwitchProps) {
  const [current, setChecked, getChecked] = useBindable(checked, onCheckedChange)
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
      <div className="tt-Switch stack">
        <div className="tt-Switch row">
          <label className="tt-Switch">
            {parts.label &&
              <div className="tt-Switch" data-part="label">
                {renderPart(parts.label, reading, props => <Label {...props} text={label} />)}
              </div>}
            <button {...native} className="tt-Switch" type="button" role="switch" data-part="control"
              aria-label={native['aria-label'] ?? label} aria-checked={current} disabled={disabled} onClick={toggle}
              style={art}>
              <span className="tt-Switch" data-part="contact" />
              <span className="tt-Switch input" />
              <span className="tt-Switch output" />
              <span className="tt-Switch hint" />
            </button>
          </label>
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
