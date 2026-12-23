import { memo } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import north from '../assets/f5ec293fe4888433.svg'
import northEast from '../assets/5e1d033ec953470d.svg'
import east from '../assets/43edb078eb13b869.svg'
import southEast from '../assets/32693f5ae8b0e38c.svg'
import south from '../assets/0f364d70ffb286ec.svg'
import southWest from '../assets/4f0c66fb9edcd9f9.svg'
import west from '../assets/ca4c0f7c26b20edf.svg'
import northWest from '../assets/24a7694960a6f91f.svg'
import outer from '../assets/5c10ea2ecd914394.svg'
import inner from '../assets/3bd704f84bd4c9de.svg'

const needles = [north, northEast, east, southEast, south, southWest, west, northWest]

// Rasterize on the same 2 px grid as the eight resting needles.
function pointerNeedle(angle: number) {
  const radians = angle * Math.PI / 180
  const dx = Math.round(22 * Math.sin(radians))
  const dy = Math.round(-22 * Math.cos(radians))
  const steps = Math.max(Math.abs(dx), Math.abs(dy))
  let path = ''
  for (let i = 1; i < steps; i++) {
    const x = 24 + Math.round(dx * i / steps)
    const y = 24 + Math.round(dy * i / steps)
    path += `M${x} ${y}h1v1h-1Z`
  }
  return { path, x: 23 + dx, y: 23 + dy }
}

export type WheelItem = Readonly<{ id: string; label: string; pinned?: boolean }>
export type IdeaWheelReading = Readonly<{
  items: readonly WheelItem[]
  selection: string
  selected?: WheelItem
}>
export type IdeaWheelOM = { needle?: boolean; caption?: boolean }
export type IdeaWheelProps = RootProps & Regions<IdeaWheelReading> & {
  /** Eight slots clockwise from twelve o'clock. */
  items: readonly WheelItem[]
  selection: string
  /** Optional needle angle in clockwise degrees from twelve o'clock. */
  angle?: number
  om?: false | IdeaWheelOM
}

function IdeaWheel({ items, selection, angle, om = {}, ...rest }: IdeaWheelProps) {
  const index = items.findIndex(item => item.id === selection)
  const selected = needles[index] ? items[index] : undefined
  const needle = angle !== undefined && Number.isFinite(angle) ? pointerNeedle(angle) : null
  const reading: IdeaWheelReading = { items, selection, selected }

  return (
    <Frame {...rest} family="IdeaWheel" reading={reading} data-selection={selection}>
      <div className="tt-IdeaWheel wheel">
        <div className="tt-IdeaWheel" data-part="dial" role="img"
          aria-label={selected ? 'Wheel, ' + selected.label : 'Wheel'}>
          <img className="tt-IdeaWheel" alt="" src={outer} style={{ inset: '17px' }} />
          <img className="tt-IdeaWheel" alt="" src={inner} style={{ inset: '34px' }} />
          {om && om.needle !== false && selected && (needle
            ? <svg className="tt-IdeaWheel" data-part="needle" aria-hidden="true" width="96" height="96"
              viewBox="0 0 48 48" shapeRendering="crispEdges" fill="var(--tt-paper)">
              <path className="tt-IdeaWheel" d={needle.path} />
              <rect className="tt-IdeaWheel" x="23" y="23" width="3" height="3" />
              <rect className="tt-IdeaWheel" x="24" y="24" width="1" height="1" fill="var(--tt-line)" />
              <rect className="tt-IdeaWheel" x={needle.x} y={needle.y} width="3" height="3" />
            </svg>
            : <img className="tt-IdeaWheel" data-part="needle" alt="" src={needles[index]} style={{ inset: '8px' }} />)}
        </div>
        {om && om.caption !== false && <div className="tt-IdeaWheel" data-part="caption">WHEEL</div>}
      </div>
    </Frame>
  )
}

export default memo(IdeaWheel)
