import Intercept from './Intercept.js'
import Sequencer from './Sequencer.js'
import Traffic from './Traffic.js'
import './Consoles.css'

export default function Consoles() {
  return (
    <div className="demo-Consoles consoles" aria-label="Instruments" role="region">
      <Intercept />
      <Traffic />
      <Sequencer />
    </div>
  )
}
