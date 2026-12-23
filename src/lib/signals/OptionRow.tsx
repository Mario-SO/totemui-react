import { memo, type ComponentProps } from 'react'
import type { Edit, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import { useBindable } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label from '../readouts/Label.js'
import Sparkline, { type SparklineProps } from '../readouts/Sparkline.js'
import StateLamp from '../readouts/StateLamp.js'
import Value from '../readouts/Value.js'

export type OptionRowReading = Readonly<{
  name: string
  selected: boolean
  disabled: boolean
}>
export type OptionRowOM = {
  binding?: Part<OptionRowReading, BindingProps>
  metadata?: Part<OptionRowReading, { label: string; value: string }>
  /** Percentage points, including zero. */
  confidence?: Part<OptionRowReading, number>
  preview?: Part<OptionRowReading, SparklineProps>
}
type Native = Omit<ComponentProps<'button'>, keyof RootProps | 'children' | 'name' | 'type' | 'disabled' | 'aria-pressed'>
export type OptionRowProps = Native & RootProps & Regions<OptionRowReading> & {
  name: string
  selected: boolean
  onSelectedChange?: (selected: boolean) => void
  disabled?: boolean
  om?: false | OptionRowOM
  onCommit?: (next: boolean, edit: Edit) => void
}

function OptionRow({
  name, selected, onSelectedChange, disabled = false, om, onCommit, className, style,
  above, below, leading, trailing, onClick, ...native
}: OptionRowProps) {
  const [current, setSelected, getSelected] = useBindable(selected, onSelectedChange)
  const reading: OptionRowReading = { name, selected: current, disabled }
  const parts = om || {}

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="OptionRow" reading={reading}>
      <div className="tt-OptionRow tt--stack">
        <button
          {...native} className="tt-OptionRow" type="button" disabled={disabled} aria-pressed={current}
          onClick={event => {
            if (disabled) return
            onClick?.(event)
            if (event.defaultPrevented) return
            const next = !getSelected()
            setSelected(next)
            onCommit?.(next, { source: event.detail === 0 ? 'keyboard' : 'pointer', originalEvent: event.nativeEvent })
          }}
        >
          <span className="tt-OptionRow tt--option">
            <span className="tt-OptionRow" aria-hidden="true">
              <StateLamp state={current ? 'selected' : 'off'} om={{ word: false }} />
            </span>
            <span className="tt-OptionRow" data-part="name">{name}</span>
          </span>
          {parts.binding &&
            <span className="tt-OptionRow" data-part="binding" aria-hidden="true">
              {renderPart(parts.binding, reading, props => <Binding {...props} />)}
            </span>}
        </button>
        {parts.metadata &&
          <div className="tt-OptionRow" data-part="metadata">
            {renderPart(parts.metadata, reading, props => <>
              <Label text={props.label} tone="muted" />
              <Label text={props.value} tone="green" />
            </>)}
          </div>}
        {parts.confidence !== undefined && parts.confidence !== false &&
          <div className="tt-OptionRow" data-part="confidence">
            {typeof parts.confidence === 'function' ? parts.confidence(reading)
              : <Value value={parts.confidence} treatment="plain" om={{ prefix: 'CONFIDENCE', unit: '%' }} />}
          </div>}
        {parts.preview &&
          <div className="tt-OptionRow" data-part="preview">
            {renderPart(parts.preview, reading, props =>
              <Sparkline {...props} plot={props.plot ?? 'stepped'} om={props.om === false ? false : {
                ...props.om, latest: props.om?.latest ?? false
              }} />)}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(OptionRow)
