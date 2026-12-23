import { memo } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'

export type WheelSlotReading = Readonly<{
  label: string
  state: 'selected' | 'idle'
  edge: 'square' | 'notched'
  pinned: boolean
}>
export type WheelSlotOM = { pinned?: boolean }
export type WheelSlotProps = RootProps & Regions<WheelSlotReading> & {
  label: string
  state?: WheelSlotReading['state']
  edge?: WheelSlotReading['edge']
  om?: false | WheelSlotOM
}

function WheelSlot({
  label, state = 'selected', edge = 'square', om, ...rest
}: WheelSlotProps) {
  const pinned = !!(om && om.pinned)
  const reading: WheelSlotReading = { label, state, edge, pinned }

  return (
    <Frame {...rest} family="WheelSlot" reading={reading} data-state={state} data-edge={edge}>
      <div className={cx('tt-WheelSlot tt--slot', state === 'idle' && 'tt--idle', edge === 'notched' && 'tt--notched')}>
        <span className="tt-WheelSlot" data-part="label">{label}</span>
        {pinned && <span className="tt-WheelSlot" data-part="pinned" role="img" aria-label="Pinned" />}
      </div>
    </Frame>
  )
}

export default memo(WheelSlot)
