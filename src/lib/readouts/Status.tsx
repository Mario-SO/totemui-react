import { memo } from 'react'
import type { Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import Chip, { type ChipReading } from './Chip.js'

export type StatusReading = Readonly<{
  items: readonly Pick<ChipReading, 'label' | 'value'>[]
  treatment: ChipReading['treatment']
}>
export type StatusOM = {
  footer?: Part<StatusReading, { rate: string | number; depth: string | number }>
}
export type StatusProps = RootProps & Regions<StatusReading> & {
  items: StatusReading['items']
  treatment?: StatusReading['treatment']
  om?: false | StatusOM
}

function Status({ items, treatment = 'inverse', om, ...rest }: StatusProps) {
  const reading: StatusReading = { items, treatment }
  const footer = om && om.footer

  return (
    <Frame {...rest} family="Status" reading={reading}>
      <div className="tt-Status tt--status">
        <div className="tt-Status" data-part="parameters">
          {items.map(({ label, value }, i) =>
            <Chip key={i} label={label} value={value} treatment={treatment} />)}
        </div>
        {footer &&
          <div className="tt-Status" data-part="footer">
            {renderPart(footer, reading, ({ rate, depth }) => <>
              <span className="tt-Status" data-part="rate">{`RATE:${rate}`}</span>
              <span className="tt-Status" data-part="depth">{`DEPTH:${depth}`}</span>
            </>)}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(Status)
