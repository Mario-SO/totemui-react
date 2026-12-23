import { memo, type ComponentProps, type CSSProperties } from 'react'
import type { Part, Region, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Live, { type LiveProps } from '../readouts/Live.js'
import Time, { type TimeProps } from '../readouts/Time.js'
import Value, { type ValueProps } from '../readouts/Value.js'
import open from '../assets/19c912f19e7a9245.svg'
import close from '../assets/91f61b402e37f16d.svg'
import hoverOpen from '../assets/f3981a00abf5312f.svg'
import hoverClose from '../assets/a40105392ef6f3ef.svg'
import activeOpen from '../assets/43d283ab1378ccdb.svg'
import activeClose from '../assets/6b54431ecb64828b.svg'

export type ButtonReading = Readonly<{
  action: string
  type: 'button' | 'submit' | 'reset'
  disabled: boolean
}>
type Detail = Region<ButtonReading> | false
export type ButtonOM = {
  id?: Part<ButtonReading, string | LabelProps>
  binding?: Part<ButtonReading, BindingProps>
  activity?: Part<ButtonReading, LiveProps>
  target?: string | Detail
  count?: number | Part<ButtonReading, ValueProps>
  lastTrigger?: Part<ButtonReading, TimeProps>
}
type Native = Omit<ComponentProps<'button'>, keyof RootProps | 'children' | 'type' | 'disabled'>
export type ButtonProps = Native & RootProps & Regions<ButtonReading> & {
  action: string
  type?: ButtonReading['type']
  disabled?: boolean
  om?: false | ButtonOM
}

const art = {
  '--open': `url("${open}")`, '--close': `url("${close}")`,
  '--hover-open': `url("${hoverOpen}")`, '--hover-close': `url("${hoverClose}")`,
  '--active-open': `url("${activeOpen}")`, '--active-close': `url("${activeClose}")`
} as CSSProperties

function Button({
  action, type = 'button', disabled = false, om, className, style,
  above, below, leading, trailing, ...native
}: ButtonProps) {
  const reading: ButtonReading = { action, type, disabled }
  const parts = om || {}

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="Button" reading={reading}>
      <div className="tt-Button stack">
        {typeof parts.id === 'function' ? parts.id(reading)
          : parts.id &&
            <Label tone="blue" om={{ rule: true }} {...typeof parts.id === 'string' ? { text: parts.id } : parts.id} />}
        <div className="tt-Button group">
          <button {...native} className="tt-Button" type={type} disabled={disabled} data-part="control">
            <span className="tt-Button" data-part="face" style={art}><span className="tt-Button">{action}</span></span>
          </button>
          {parts.binding &&
            <div className="tt-Button" data-part="binding">
              {renderPart(parts.binding, reading, props => <Binding {...props} />)}
            </div>}
        </div>
        {renderPart(parts.activity, reading, props => <Live {...props} />)}
        {typeof parts.target === 'function' ? parts.target(reading)
          : typeof parts.target === 'string' &&
            <div className="tt-Button" data-part="target"><span className="tt-Button">{parts.target}</span></div>}
        {typeof parts.count === 'function' ? parts.count(reading)
          : parts.count !== undefined && parts.count !== false &&
            <div className="tt-Button" data-part="count">
              <Label text="HITS" tone="muted" />
              <Value {...typeof parts.count === 'number' ? { value: parts.count } : parts.count} />
            </div>}
        {renderPart(parts.lastTrigger, reading, props =>
          <div className="tt-Button" data-part="last-trigger"><Label text="LAST" tone="muted" /><Time {...props} /></div>)}
      </div>
    </Frame>
  )
}

export default memo(Button)
