import { DataTag, Scope } from 'totemui-react'
import { useSweep } from '../motion.js'
import { targets } from './data.js'
import first from './9335ded034b6fd89.svg'
import second from './00d298d64a015ec7.svg'
import third from './cd4b36e514e321d9.svg'
import fourth from './8fb6250fbfc864c4.svg'
import fifth from './1a13ceba7c33f8ff.svg'
import './Tracking.css'

// Original leaders are drawn on the 2× instrument board.
const leaders = [
  { src: first, x: 104, y: 41.5 }, { src: second, x: 203, y: 109.5 }, { src: third, x: 117, y: 177.5 },
  { src: fourth, x: 239, y: 241.5 }, { src: fifth, x: 165, y: 276.5 }
]

export default function Tracking({ scanning = true, angle, labels = true }: {
  scanning?: boolean
  angle?: number
  labels?: boolean
}) {
  const { angle: swept, observe } = useSweep(scanning && angle === undefined)

  return (
    <div className="demo-Tracking tracking" ref={observe}>
      <Scope blips={targets} sweep={scanning ? 'scanning' : 'still'} angle={angle ?? swept} />
      {labels && <>
        <div className="demo-Tracking leaders" aria-hidden="true">
          {leaders.map(leader =>
            <img key={leader.src} className="demo-Tracking" src={leader.src} alt=""
              style={{ left: leader.x, top: leader.y }} />)}
        </div>
        <div className="demo-Tracking tags">
          {targets.map((target, i) =>
            <DataTag key={target.id} title={'IDEA ' + target.id} value={target.value}
              state={i === 1 ? 'selected' : i === 4 ? 'pinned' : 'idle'} om={{ leader: false }} />)}
        </div>
      </>}
    </div>
  )
}
