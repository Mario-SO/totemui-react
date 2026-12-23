import { memo } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import Label from './Label.js'
import Value, { type Treatment } from './Value.js'

export type ChipReading = Readonly<{
  label: string
  value: string | number
  treatment: Treatment
}>
export type ChipOM = Record<string, never>
export type ChipProps = RootProps & Regions<ChipReading> & {
  label: string
  value: string | number
  treatment?: Treatment
  om?: false | ChipOM
}

function Chip({ label, value, treatment = 'inverse', om: _om, ...rest }: ChipProps) {
  const reading: ChipReading = { label, value, treatment }

  return (
    <Frame {...rest} family="Chip" reading={reading}>
      <div className="tt-Chip tt--chip">
        <Label text={label} tone="muted" />
        <Value value={value} treatment={treatment} />
      </div>
    </Frame>
  )
}

export default memo(Chip)
