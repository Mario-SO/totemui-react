import type { KeyboardEvent, PointerEvent } from 'react'
import { IdeaWheel, WheelSlot, type IdeaWheelOM, type WheelItem } from 'totemui-react'
import { cx } from '../../lib/internal/part.js'
import { useBindable, useLive } from '../../lib/internal/state.js'
import { directions } from './data.js'
import './Direction.css'

// Slot centers in the 254 × 192 instrument. Labels may change width when pinned.
const centers = [[126.75, 13.5], [201.75, 30], [217.25, 96], [201.75, 159],
  [126.75, 177], [51.75, 159], [36.25, 96], [52.75, 30]]

const quiet: IdeaWheelOM = { caption: false }

function slotAt(angle: number | undefined, slot: number) {
  return angle === undefined ? slot - 1 : Math.round(angle / 45) % 8
}

export default function Direction({
  items = directions, slot: value = 3, onSlotChange, showSlots = true, om = quiet, label = 'Idea direction'
}: {
  items?: readonly WheelItem[]
  label?: string
  slot?: number
  onSlotChange?: (slot: number) => void
  showSlots?: boolean
  om?: IdeaWheelOM
}) {
  const [slot, setSlot, getSlot] = useBindable(value, onSlotChange)
  const [angle, setAngle, getAngle] = useLive<number | undefined>(undefined)
  const active = slotAt(angle, slot)

  function aim(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary) return
    const box = event.currentTarget.getBoundingClientRect()
    const dx = event.clientX - box.left - box.width / 2
    // The catalog's square dial may have a caption underneath.
    const dy = event.clientY - box.top - (showSlots ? box.height : box.width) / 2
    const scale = box.width / (showSlots ? 254 : 112)
    setAngle(Math.hypot(dx, dy) < 6 * scale ? undefined : (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360)
  }

  function start(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    aim(event)
  }

  function finish(event: PointerEvent<HTMLElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    aim(event)
    setSlot(slotAt(getAngle(), getSlot()) + 1)
    setAngle(undefined)
  }

  function step(event: KeyboardEvent) {
    const slot = getSlot()
    switch (event.key) {
      case 'ArrowRight': case 'ArrowUp': setSlot(slot % 8 + 1); break
      case 'ArrowLeft': case 'ArrowDown': setSlot((slot + 6) % 8 + 1); break
      case 'Home': setSlot(1); break
      case 'End': setSlot(8); break
      default: return
    }
    setAngle(undefined)
    event.preventDefault()
  }

  return (
    <div className={cx('demo-Direction compass', !showSlots && 'compact')}
      role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={8}
      aria-valuenow={slot} aria-valuetext={items[slot - 1].label}
      onPointerDown={start} onPointerMove={aim} onPointerUp={finish}
      onPointerLeave={() => setAngle(undefined)} onPointerCancel={() => setAngle(undefined)}
      onKeyDown={step}>
      <IdeaWheel items={items} selection={items[active].id} angle={angle} om={om} />
      {showSlots && items.map((item, i) =>
        <div key={item.id} className="demo-Direction slot" style={{ left: centers[i][0], top: centers[i][1] }}>
          <WheelSlot label={item.label} state={active === i ? 'selected' : 'idle'} om={{ pinned: item.pinned }} />
        </div>)}
    </div>
  )
}
