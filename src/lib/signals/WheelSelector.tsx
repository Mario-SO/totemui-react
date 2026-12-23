import { memo, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { Regions, RootProps } from '../types.js'
import FormValue from '../internal/FormValue.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { useBindable, useLive } from '../internal/state.js'
import IdeaWheel, { type WheelItem } from '../readouts/IdeaWheel.js'
import WheelSlot from '../readouts/WheelSlot.js'

export type WheelSelectorReading = Readonly<{
  label: string
  items: readonly WheelItem[]
  value: string
  selected?: WheelItem
  /** The item under the needle while the pointer aims. */
  aimed?: WheelItem
  disabled: boolean
}>
export type WheelSelectorOM = {
  /** Labels around the dial. */
  slots?: boolean
  needle?: boolean
  caption?: boolean
}
type Native = Omit<ComponentProps<'div'>, keyof RootProps | keyof Regions<never> | 'children' | 'role' | 'defaultValue' |
  'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow' | 'aria-valuetext'>
export type WheelSelectorProps = Native & RootProps & Regions<WheelSelectorReading> & {
  label: string
  /** Evenly spaced, clockwise from twelve o'clock. */
  items: readonly WheelItem[]
  value: string
  onValueChange?: (value: string) => void
  /** Submit the value with a form under this name. */
  name?: string
  form?: string
  disabled?: boolean
  om?: false | WheelSelectorOM
}

const dial = 112
const width = 254, height = 192

/** Slot centers sit where a ray from the hub meets a rounded box, so wide labels clear the dial. */
function slotCenter(index: number, count: number) {
  const a = index * 2 * Math.PI / count
  const x = Math.sin(a), y = Math.cos(a)
  const along = (x ** 4 + y ** 4) ** -.25
  return { left: Math.round(width / 2 + x * along * 90), top: Math.round(height / 2 - y * along * 82) }
}

function WheelSelector({
  label, items, value, onValueChange, name, form, disabled = false, om = {},
  className, style, above, below, leading, trailing,
  onPointerDown, onPointerMove, onPointerUp, onPointerLeave, onPointerCancel, onKeyDown, ...native
}: WheelSelectorProps) {
  const [current, setValue, getValue] = useBindable(value, onValueChange)
  const [initial] = useState(current)
  const [angle, setAngle, getAngle] = useLive<number | undefined>(undefined)
  const index = items.findIndex(item => item.id === current)
  const aimed = angle === undefined || disabled ? undefined : items[slotAt(angle)]
  const slots = om && om.slots !== false
  const reading: WheelSelectorReading = { label, items, value: current, selected: items[index], aimed, disabled }

  function slotAt(angle: number) {
    return Math.round(angle * items.length / 360) % items.length
  }

  function aim(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || disabled) return
    const box = event.currentTarget.getBoundingClientRect()
    const scale = box.width / (slots ? width : dial)
    const dx = event.clientX - box.left - box.width / 2
    // A caption can hang below the dial.
    const dy = event.clientY - box.top - (slots ? height : dial) * scale / 2
    setAngle(Math.hypot(dx, dy) < 6 * scale ? undefined : (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360)
  }

  function step(event: KeyboardEvent) {
    onKeyDown?.(event as KeyboardEvent<HTMLDivElement>)
    if (event.defaultPrevented || disabled || !items.length) return
    const at = items.findIndex(item => item.id === getValue()), count = items.length
    let next: number
    switch (event.key) {
      case 'ArrowRight': case 'ArrowUp': next = (at + 1) % count; break
      case 'ArrowLeft': case 'ArrowDown': next = at < 0 ? count - 1 : (at + count - 1) % count; break
      case 'Home': next = 0; break
      case 'End': next = count - 1; break
      default: return
    }
    setValue(items[next].id)
    setAngle(undefined)
    event.preventDefault()
  }

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="WheelSelector" reading={reading}>
      <div {...native} className={cx('tt-WheelSelector tt--wheel', !slots && 'tt--compact', disabled && 'tt--disabled')}
        style={slots ? { width, height } as CSSProperties : undefined}
        role="slider" tabIndex={disabled ? -1 : 0} aria-label={native['aria-label'] ?? label} aria-disabled={disabled}
        aria-valuemin={1} aria-valuemax={Math.max(1, items.length)} aria-valuenow={Math.max(1, index + 1)}
        aria-valuetext={items[index]?.label ?? 'None'}
        onPointerDown={event => {
          onPointerDown?.(event)
          if (event.defaultPrevented || disabled || !event.isPrimary || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          aim(event)
        }}
        onPointerMove={event => { onPointerMove?.(event); aim(event) }}
        onPointerUp={event => {
          onPointerUp?.(event)
          if (disabled || !event.currentTarget.hasPointerCapture(event.pointerId)) return
          aim(event)
          const angle = getAngle()
          if (angle !== undefined && items.length) setValue(items[slotAt(angle)].id)
          setAngle(undefined)
        }}
        onPointerLeave={event => { onPointerLeave?.(event); setAngle(undefined) }}
        onPointerCancel={event => { onPointerCancel?.(event); setAngle(undefined) }}
        onKeyDown={step}>
        <IdeaWheel items={items} selection={(aimed ?? items[index])?.id ?? ''} angle={disabled ? undefined : angle}
          om={{ needle: om && om.needle !== false, caption: om && !!om.caption }} />
        {slots && items.map((item, i) =>
          <span key={item.id} className="tt-WheelSelector tt--slot" style={slotCenter(i, items.length)}>
            <WheelSlot label={item.label} state={item === (aimed ?? items[index]) ? 'selected' : 'idle'}
              om={{ pinned: item.pinned }} />
          </span>)}
      </div>
      {name && <FormValue name={name} form={form} value={items[index]?.id} disabled={disabled} onReset={() => setValue(initial)} />}
    </Frame>
  )
}

export default memo(WheelSelector)
