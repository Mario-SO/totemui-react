import { useRef, useState } from 'react'
import { XYPad, type XYPadOM } from 'totemui-react'
import { useVisibleMotion } from '../motion.js'
import { seedPoints, type SharedCatalog } from '../shared.js'

// Round the far corner, then trace the same curls on the way back.
const outward = [...seedPoints, { x: 50, y: 41 }]
const loop = [...outward, ...outward.map(({ x, y }) => ({ x: -x, y: -y }))]

const interval = 200
const duration = (seedPoints.length - 1) * interval
const recorded = seedPoints.map((point, i) => ({ point, time: i * interval }))

function positionAt(ms: number) {
  const phase = ms / interval
  const index = Math.floor(phase)
  const t = phase - index
  const a = loop[index % loop.length]
  const b = loop[(index + 1) % loop.length]
  return {
    x: Math.round(a.x + (b.x - a.x) * t),
    y: Math.round(a.y + (b.y - a.y) * t)
  }
}

export default function SpiralPad({ shared, grid, trail = true, coordinates = false }: {
  shared: SharedCatalog
  grid: NonNullable<XYPadOM>['grid']
  trail?: boolean
  coordinates?: boolean
}) {
  const [focused, setFocused] = useState(false)
  const elapsed = useRef(duration)
  const history = useRef(recorded)
  const observe = useVisibleMotion(!focused, ms => {
    // Sample only the tip. A recorded point stays fixed until it ages out.
    const time = elapsed.current += ms
    const point = positionAt(time)
    const last = history.current[history.current.length - 1].point
    if (last.x === point.x && last.y === point.y) return
    history.current = [...history.current.filter(sample => sample.time >= time - duration), { point, time }]
    shared.setPoints(history.current.map(sample => sample.point))
  })

  return (
    <div ref={observe}>
      <XYPad label="Position" value={shared.point} onValueChange={shared.move}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        om={{ grid, trail: trail && { points: shared.points }, coordinates }} />
    </div>
  )
}
