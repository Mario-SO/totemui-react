import { memo, type ReactNode } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'

export type ControlsReading = Readonly<{
  palette: string
  motion: string
  variants: string
  layout: 'panel' | 'inline'
}>
export type ControlsOM = Record<string, never>
export type ControlsProps = RootProps & Regions<ControlsReading> & {
  palette: string
  motion: string
  variants: string
  motionControl?: ReactNode
  layout?: ControlsReading['layout']
  om?: false | ControlsOM
}

function Controls({
  palette, motion, motionControl, variants, layout = 'panel', om: _om, ...rest
}: ControlsProps) {
  const reading: ControlsReading = { palette, motion, variants, layout }

  return (
    <Frame {...rest} family="Controls" reading={reading} data-layout={layout}>
      {layout === 'inline'
        ? <div className="tt-Controls" data-part="inline">
          <span className="tt-Controls" data-part="palette">{palette}</span>
          <span className="tt-Controls" data-part="variants">{variants}</span>
          <span className="tt-Controls" data-part="motion">{motionControl || motion}</span>
        </div>
        : <div className="tt-Controls" data-part="panel">
          <div className="tt-Controls" data-part="tab">CTRL</div>
          <dl className="tt-Controls">
            <div className="tt-Controls">
              <dt className="tt-Controls">Palette</dt>
              <dd className="tt-Controls" data-part="palette">{palette}</dd>
            </div>
            <div className="tt-Controls">
              <dt className="tt-Controls">Motion</dt>
              <dd className="tt-Controls" data-part="motion">{motionControl || motion}</dd>
            </div>
            <div className="tt-Controls">
              <dt className="tt-Controls">Variants</dt>
              <dd className="tt-Controls" data-part="variants">{variants}</dd>
            </div>
          </dl>
        </div>}
    </Frame>
  )
}

export default memo(Controls)
