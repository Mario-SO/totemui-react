import { memo, useEffect, useRef, useState, type ComponentProps } from 'react'
import type { Edit, Owned, Part, Region, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import { useBindable, useFormReset, useIsomorphicLayoutEffect, useMergedRef } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Counter, { type CounterProps } from '../readouts/Counter.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Meter, { type MeterProps } from '../readouts/Meter.js'
import Time, { type TimeProps } from '../readouts/Time.js'

export type TextInputReading = Readonly<{
  label: string
  value: string
  disabled: boolean
  status: 'READY' | 'DRAFT' | 'LOCKED'
}>
export type TextInputOM = {
  label?: Part<TextInputReading, Owned<LabelProps, 'text'>>
  shortcut?: Part<TextInputReading, BindingProps>
  tokenCount?: Part<TextInputReading, CounterProps>
  mode?: Part<TextInputReading, string | LabelProps>
  budget?: Part<TextInputReading, MeterProps>
  target?: Part<TextInputReading, string | LabelProps>
  lastSubmission?: Part<TextInputReading, TimeProps>
  trace?: false | Region<TextInputReading>
}
type Native = Omit<ComponentProps<'input'>, keyof RootProps | 'children' | 'type' | 'value' | 'disabled' | 'role'>
export type TextInputProps = Native & RootProps & Regions<TextInputReading> & {
  label: string
  value: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  om?: false | TextInputOM
  onCommit?: (value: string, edit: Edit) => void
  /** The native event: React has no synthetic one for inputs. */
  onSelectionChange?: (event: Event) => void
}

function TextInput({
  label, value, onValueChange, disabled = false, om, onCommit, defaultValue, ref,
  onFocus, onBlur, onSelectionChange, onChange,
  className, style, above, below, leading, trailing, ...native
}: TextInputProps) {
  const [current, setValue] = useBindable(value, onValueChange)
  const [focused, setFocused] = useState(false)
  const [selected, setSelected] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const attach = useMergedRef(input, ref)
  const parts = om || {}
  const status = disabled ? 'LOCKED' : focused && !selected ? 'DRAFT' : 'READY'
  const reading: TextInputReading = { label, value: current, disabled, status }

  useFormReset(input, () => setValue(String(defaultValue ?? '')))

  function readSelection(node: HTMLInputElement) {
    setSelected(node.selectionStart !== node.selectionEnd)
  }

  // React's onChange follows every `input` event, so the native commit needs its own listener.
  const latest = useRef({ disabled, onCommit, onSelectionChange })
  useIsomorphicLayoutEffect(() => { latest.current = { disabled, onCommit, onSelectionChange } })
  useEffect(() => {
    const node = input.current
    if (!node) return
    function commit(event: Event) {
      const { disabled, onCommit } = latest.current
      if (!disabled && !event.defaultPrevented) onCommit?.(node!.value, { source: 'text', originalEvent: event })
    }
    function select(event: Event) {
      readSelection(node!)
      latest.current.onSelectionChange?.(event)
    }
    node.addEventListener('change', commit)
    node.addEventListener('selectionchange', select)
    return () => {
      node.removeEventListener('change', commit)
      node.removeEventListener('selectionchange', select)
    }
  }, [])

  function caption(name: 'mode' | 'target') {
    const part = parts[name]
    if (typeof part === 'function') return part(reading)
    if (part === undefined || part === false) return null
    return (
      <div className="tt-TextInput" data-part={name}>
        <Label text={name === 'mode' ? 'MODE' : 'TO'} tone="muted" />
        <Label tone={name === 'mode' ? 'green' : 'paper'} {...typeof part === 'string' ? { text: part } : part} />
      </div>
    )
  }

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="TextInput" reading={reading}>
      <div className="tt-TextInput tt--stack">
        <label className="tt-TextInput tt--input">
          {parts.label &&
            <span className="tt-TextInput" data-part="label">
              {renderPart(parts.label, reading, props => <Label tone="muted" {...props} text={label} />)}
            </span>}
          <span className={cx('tt-TextInput tt--field', status === 'DRAFT' && 'tt--draft')}>
            <span className="tt-TextInput tt--line">
              <input
                {...native} ref={attach} className="tt-TextInput" type="text" data-part="control"
                aria-label={native['aria-label'] ?? label} value={current} disabled={disabled}
                onChange={event => {
                  setValue(event.currentTarget.value)
                  onChange?.(event)
                }}
                onFocus={event => {
                  setFocused(true)
                  onFocus?.(event)
                  readSelection(event.currentTarget)
                }}
                onBlur={event => {
                  setFocused(false)
                  onBlur?.(event)
                }}
              />
            </span>
            <span className="tt-TextInput" aria-hidden="true" data-part="status">
              <Label text={status} tone={disabled ? 'muted' : status === 'DRAFT' ? 'pink' : 'blue'} />
            </span>
          </span>
        </label>
        {renderPart(parts.tokenCount, reading, props =>
          <div className="tt-TextInput" data-part="token-count"><Counter {...props} /><Label tone="muted" text="TOK" /></div>)}
        {renderPart(parts.budget, reading, props =>
          <Meter {...props} om={props.om === false ? false : { scale: false, ...props.om }} />)}
        {caption('mode')}
        {caption('target')}
        {renderPart(parts.shortcut, reading, props => <Binding {...props} />)}
        {renderPart(parts.lastSubmission, reading, props =>
          <div className="tt-TextInput" data-part="last-submission"><Label tone="muted" text="SENT" /><Time {...props} /></div>)}
        {parts.trace && parts.trace(reading)}
      </div>
    </Frame>
  )
}

export default memo(TextInput)
