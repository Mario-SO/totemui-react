import { memo } from 'react'
import type { Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import Label, { type LabelProps } from './Label.js'

export type Treatment = 'inverse' | 'plain' | 'accent'
export type ValueReading = Readonly<{
  value: number | string
  text: string
  treatment: Treatment
}>
type Caption = string | Part<ValueReading, LabelProps>
export type ValueOM = { prefix?: Caption; unit?: Caption }
export type ValueProps = RootProps & Regions<ValueReading> & {
  value: number | string
  format?: (value: number | string) => string
  treatment?: Treatment
  om?: false | ValueOM
}

function caption(name: keyof ValueOM, part: Caption | undefined, reading: ValueReading) {
  if (part === false || part === undefined) return null
  return (
    <div className="tt-Value tt--caption" data-part={name}>
      {typeof part === 'function' ? part(reading)
        : typeof part === 'string' ? <Label text={part} tone="muted" />
          : <Label {...part} tone={part.tone ?? 'muted'} />}
    </div>
  )
}

function Value({ value, format, treatment = 'inverse', om, ...rest }: ValueProps) {
  const text = format ? format(value) : String(value)
  const reading: ValueReading = { value, text, treatment }

  return (
    <Frame {...rest} family="Value" reading={reading}>
      <div className="tt-Value tt--value">
        {caption('prefix', om && om.prefix, reading)}
        <span className="tt-Value" data-part="value" data-treatment={treatment}>{text}</span>
        {caption('unit', om && om.unit, reading)}
      </div>
    </Frame>
  )
}

export default memo(Value)
