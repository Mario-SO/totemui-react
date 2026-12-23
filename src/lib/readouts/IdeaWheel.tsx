import { memo } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'

// Rasterize on a 2 px grid.
function pointerNeedle(angle: number) {
  const radians = angle * Math.PI / 180
  const dx = Math.round(22 * Math.sin(radians))
  const dy = Math.round(-22 * Math.cos(radians))
  const steps = Math.max(Math.abs(dx), Math.abs(dy))
  let path = ''
  for (let i = 0; i <= steps; i++) {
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
  /** Evenly spaced slots, clockwise from twelve o'clock. */
  items: readonly WheelItem[]
  selection: string
  /** Needle angle in clockwise degrees from twelve o'clock. It rests on the selection by default. */
  angle?: number
  om?: false | IdeaWheelOM
}

function IdeaWheel({ items, selection, angle, om = {}, ...rest }: IdeaWheelProps) {
  const index = items.findIndex(item => item.id === selection)
  const selected = items[index]
  const needle = pointerNeedle(angle !== undefined && Number.isFinite(angle) ? angle : index * 360 / items.length)
  const reading: IdeaWheelReading = { items, selection, selected }

  return (
    <Frame {...rest} family="IdeaWheel" reading={reading} data-selection={selection}>
      <div className="tt-IdeaWheel tt--wheel">
        <div className="tt-IdeaWheel" data-part="dial" role="img"
          aria-label={selected ? 'Wheel, ' + selected.label : 'Wheel'}>
          <svg className="tt-IdeaWheel tt--rings" width="112" height="112" aria-hidden="true" fill="none" stroke="var(--tt-muted)">
            <circle cx="56" cy="56" r="38.5" />
            <circle cx="56" cy="56" r="21.5" />
          </svg>
          {om && om.needle !== false && selected &&
            <svg className="tt-IdeaWheel" data-part="needle" aria-hidden="true" width="96" height="96"
              viewBox="0 0 48 48" shapeRendering="crispEdges" fill="var(--tt-paper)">
              <path className="tt-IdeaWheel" d={needle.path} />
              <rect className="tt-IdeaWheel" x="23" y="23" width="3" height="3" />
              <rect className="tt-IdeaWheel" x="24" y="24" width="1" height="1" fill="var(--tt-line)" />
              <rect className="tt-IdeaWheel" x={needle.x} y={needle.y} width="3" height="3" />
            </svg>}
        </div>
        {om && om.caption !== false && <div className="tt-IdeaWheel" data-part="caption">WHEEL</div>}
      </div>
    </Frame>
  )
}

export default memo(IdeaWheel)
