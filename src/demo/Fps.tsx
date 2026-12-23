import { FPS_CHOICES, useClockFps, type FpsChoice } from 'totemui-react'
import { clock } from './motion.js'
import './Fps.css'

export default function Fps({ label = 'Motion FPS' }: { label?: string }) {
  const fps = useClockFps(clock)
  return (
    <select className="demo-Fps" aria-label={label} value={fps}
      onChange={event => { clock.fps = Number(event.currentTarget.value) as FpsChoice }}>
      {FPS_CHOICES.map(fps => <option key={fps} className="demo-Fps" value={fps}>{fps} FPS</option>)}
    </select>
  )
}
