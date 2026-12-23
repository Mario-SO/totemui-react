import { memo, useRef, useState, type ComponentProps } from 'react'
import type { Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import { useBindable, useFormReset, useMergedRef } from '../internal/state.js'
import Label, { type LabelProps } from '../readouts/Label.js'

export type DropdownOption = Readonly<{ id: string; label: string; disabled?: boolean }>
export type DropdownReading = Readonly<{
  label: string
  value: string
  selected?: DropdownOption
  options: readonly DropdownOption[]
  disabled: boolean
}>
export type DropdownOM = { label?: Part<DropdownReading, Owned<LabelProps, 'text'>> }
type Native = Omit<ComponentProps<'select'>, keyof RootProps | keyof Regions<never> | 'children' | 'value' | 'defaultValue' | 'multiple' | 'size' | 'role'>
export type DropdownProps = Native & RootProps & Regions<DropdownReading> & {
  label: string
  options: readonly DropdownOption[]
  value: string
  onValueChange?: (value: string) => void
  om?: false | DropdownOM
}

/** A native select, so phones keep their own picker. Browsers that can style the list get the theme's. */
function Dropdown({
  label, options, value, onValueChange, disabled = false, om, onChange, ref,
  className, style, above, below, leading, trailing, ...native
}: DropdownProps) {
  const [current, setValue] = useBindable(value, onValueChange)
  const [initial] = useState(current)
  const select = useRef<HTMLSelectElement>(null)
  const attach = useMergedRef(select, ref)
  const reading: DropdownReading = {
    label, value: current, options, disabled, selected: options.find(option => option.id === current)
  }
  useFormReset(select, () => setValue(initial))

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="Dropdown" reading={reading}>
      <label className="tt-Dropdown tt--dropdown">
        {om && renderPart(om.label, reading, props =>
          <span className="tt-Dropdown" data-part="label"><Label tone="muted" {...props} text={label} /></span>)}
        <span className="tt-Dropdown tt--field">
          <select {...native} ref={attach} className="tt-Dropdown" data-part="control" disabled={disabled}
            aria-label={native['aria-label'] ?? label} value={current}
            onChange={event => {
              setValue(event.currentTarget.value)
              onChange?.(event)
            }}>
            {!reading.selected && <option value={current} hidden />}
            {options.map(option =>
              <option key={option.id} className="tt-Dropdown" value={option.id} disabled={option.disabled}>{option.label}</option>)}
          </select>
          <span className="tt-Dropdown" data-part="arrow" aria-hidden="true" />
        </span>
      </label>
    </Frame>
  )
}

export default memo(Dropdown)
