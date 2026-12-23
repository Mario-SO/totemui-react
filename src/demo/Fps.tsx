import { Dropdown, FPS_CHOICES, useClockFps, type FpsChoice } from 'totemui-react'
import { clock } from './motion.js'
import './Fps.css'

const options = FPS_CHOICES.map(fps => ({ id: String(fps), label: fps + ' FPS' }))

export default function Fps({ label = 'Motion FPS' }: { label?: string }) {
  const fps = useClockFps(clock)
  return <Dropdown className="demo-Fps fps-select" label={label} options={options} value={String(fps)}
    onValueChange={next => { clock.fps = Number(next) as FpsChoice }} />
}
