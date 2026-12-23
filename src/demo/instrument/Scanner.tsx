import { EventLanes, TimeAxis } from 'totemui-react'
import { scanner } from './data.js'
import './Scanner.css'

const elapsed = 12
const span = 30
const start = -7.8

export default function Scanner() {
  return (
    <div className="demo-Scanner scanner">
      <EventLanes tracks={scanner} window={[start, start + span]} om={{ playhead: { at: elapsed } }} />
      <TimeAxis elapsed={elapsed} span={span} />
    </div>
  )
}
