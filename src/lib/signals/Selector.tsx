import { memo, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react'
import type { Edit, Owned, Part, Regions, RootProps } from '../types.js'
import FormValue from '../internal/FormValue.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import { useBindable } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Sparkline, { type SparklineProps } from '../readouts/Sparkline.js'
import Value, { type ValueProps } from '../readouts/Value.js'

export type SelectorOption = Readonly<{
  id: string
  label: string
  code?: string
  description?: string
  disabled?: boolean
}>
export type SelectorReading = Readonly<{
  label: string
  value: string
  selected: SelectorOption | undefined
  options: readonly SelectorOption[]
  disabled: boolean
}>
type Caption = string | Part<SelectorReading, LabelProps>
export type SelectorOM = {
  label?: Part<SelectorReading, Owned<LabelProps, 'text'>>
  bindings?: Part<SelectorReading, readonly BindingProps[]>
  description?: true | Caption
  mode?: Caption
  preview?: Part<SelectorReading, ValueProps>
  trend?: Part<SelectorReading, SparklineProps>
  previous?: Caption
}
type Native = Omit<ComponentProps<'div'>, keyof RootProps | 'children' | 'role' | 'tabIndex'>
export type SelectorProps = Native & RootProps & Regions<SelectorReading> & {
  label: string
  value: string
  onValueChange?: (value: string) => void
  options: readonly SelectorOption[]
  /** Submit the value with a form under this name. */
  name?: string
  form?: string
  columns?: number
  option?: (option: SelectorOption, checked: boolean) => ReactNode
  disabled?: boolean
  om?: false | SelectorOM
  onCommit?: (value: string, edit: Edit) => void
}

function Selector({
  label, value, onValueChange, options, name, form, columns, option, disabled = false, om, onCommit,
  className, style, above, leading, trailing, below, onKeyDown, ...native
}: SelectorProps) {
  const [current, setValue, getValue] = useBindable(value, onValueChange)
  const [initial] = useState(current)
  const selected = options.find(item => item.id === current)
  const entry = selected && !selected.disabled ? selected : options.find(item => !item.disabled)
  const reading: SelectorReading = { label, value: current, options, selected, disabled }
  const parts = om || {}

  function choose(id: string, originalEvent: Event, source: Edit['source']) {
    if (disabled || id === getValue()) return
    setValue(id)
    onCommit?.(id, { originalEvent, source })
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event)
    if (disabled || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const radios = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(':scope > button:enabled'))
    const index = radios.findIndex(button => button === event.target)
    if (index < 0) return
    let next: number
    switch (event.key) {
      case 'Home': next = 0; break
      case 'End': next = radios.length - 1; break
      case 'ArrowLeft':
      case 'ArrowUp': next = (index + radios.length - 1) % radios.length; break
      case 'ArrowRight':
      case 'ArrowDown': next = (index + 1) % radios.length; break
      default: return
    }
    event.preventDefault()
    const target = radios[next]
    target.focus()
    choose(target.value, event.nativeEvent, 'keyboard')
  }

  function caption(name: 'description' | 'mode' | 'previous', part: Caption | undefined) {
    if (typeof part === 'function') return part(reading)
    if (part === undefined || part === false) return null
    return (
      <div className="tt-Selector tt--caption" data-part={name}>
        {name !== 'description' && <Label tone="muted" text={name === 'mode' ? 'MODE' : 'PREV'} />}
        <Label tone={name === 'mode' ? 'green' : name === 'previous' ? 'pink' : 'muted'}
          {...typeof part === 'string' ? { text: part } : part} />
      </div>
    )
  }

  return (
    <Frame className={className} style={style} above={above} leading={leading} trailing={trailing} below={below}
      family="Selector" reading={reading}>
      <div className="tt-Selector tt--selector">
        {renderPart(parts.label, reading, props => <Label tone="muted" {...props} text={label} />)}

        <div aria-label={label} {...native} className="tt-Selector" role="radiogroup" aria-disabled={disabled}
          tabIndex={-1} style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, auto)` }} onKeyDown={navigate}>
          {options.map(item => {
            const checked = item.id === current
            return (
              <button key={item.id} className="tt-Selector" type="button" role="radio" aria-checked={checked}
                aria-label={item.label} title={item.description} value={item.id} disabled={disabled || item.disabled}
                tabIndex={!disabled && item === entry ? 0 : -1}
                onClick={event => {
                  event.currentTarget.focus()
                  choose(item.id, event.nativeEvent, event.detail === 0 ? 'keyboard' : 'pointer')
                }}>
                <span className={cx('tt-Selector tt--face', item.code !== undefined && !option && 'tt--coded')}>
                  {option ? option(item, checked) : <>
                    {item.code !== undefined && <span className="tt-Selector tt--code">{item.code}</span>}
                    <span className="tt-Selector tt--text">{item.label}</span>
                  </>}
                </span>
              </button>
            )
          })}
        </div>

        {name && <FormValue name={name} form={form} value={selected ? current : undefined} disabled={disabled}
          onReset={() => setValue(initial)} />}

        {typeof parts.bindings === 'function' ? parts.bindings(reading)
          : parts.bindings && parts.bindings.length > 0 &&
            <div className="tt-Selector" data-part="bindings">
              {parts.bindings.map((binding, index) => <Binding key={index} {...binding} />)}
            </div>}
        {caption('description', parts.description === true ? selected?.description : parts.description)}
        {caption('mode', parts.mode)}
        {renderPart(parts.preview, reading, props => <Value treatment="plain" {...props} />)}
        {renderPart(parts.trend, reading, props =>
          <Sparkline {...props} om={props.om === false ? false : {
            ...props.om, latest: props.om?.latest ?? false
          }} />)}
        {caption('previous', parts.previous)}
      </div>
    </Frame>
  )
}

export default memo(Selector)
