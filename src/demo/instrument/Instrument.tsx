import { useState } from 'react'
import { Button, Controls, Header, Label, Live, Selector, Stepper, Switch, WheelSelector, useClockFps, type Treatment } from 'totemui-react'
import Fps from '../Fps.js'
import { clock } from '../motion.js'
import Tracking from './Tracking.js'
import Scanner from './Scanner.js'
import Channel from './Channel.js'
import { directions, keys } from './data.js'
import './Instrument.css'

const treatments = ['inverse', 'plain', 'accent'].map(id => ({ id, label: id.toUpperCase() }))

export default function Instrument() {
  const fps = useClockFps(clock)
  const [treatment, setTreatment] = useState<Treatment>('inverse')
  const [slot, setSlot] = useState(3)
  const [pins, setPins] = useState(() => directions.map(item => item.pinned ?? false))
  const [scanning, setScanning] = useState(true)
  const [labels, setLabels] = useState(true)
  const [panel, setPanel] = useState(false)
  const items = directions.map((item, i) => ({ ...item, pinned: pins[i] }))
  const selected = items[slot - 1]

  return (
    <div className="demo-Instrument" id="instrument">
      <section className="demo-Instrument" aria-label="Header">
        <div className="demo-Instrument heading">
          <h2 className="demo-Instrument"><Label text="HEADER" tone="green" om={{ rule: true }} /></h2>
          <Button action="BOARD" aria-label="Open TOTEMui board" onClick={() => location.assign('?example=board')} />
        </div>
        <Header title="TOTEMUI" om={{ keys: { keys }, status: 'READY    /    RUN 04', readouts: { simulation: 15, motion: scanning ? fps : 0 } }} />
      </section>
      <section className="demo-Instrument" aria-label="Controls">
        <div className="demo-Instrument heading">
          <h2 className="demo-Instrument"><Label text="CONTROLS" tone="green" om={{ rule: true }} /></h2>
          <Button action={panel ? 'INLINE' : 'PANEL'} aria-label="Panel layout" aria-pressed={panel} onClick={() => setPanel(!panel)} />
        </div>
        <Controls palette="GLACIER" variants={panel ? 'PX 4' : 'PX 5'} motion={scanning ? fps + ' FPS' : 'STILL'}
          layout={panel ? 'panel' : 'inline'} motionControl={scanning ? <Fps /> : 'STILL'} />
      </section>
      <section className="demo-Instrument" aria-label="Idea wheel">
        <div className="demo-Instrument heading">
          <h2 className="demo-Instrument"><Label text="IDEA WHEEL" tone="green" om={{ rule: true }} /></h2>
          <Stepper label="Slot" value={slot} onValueChange={setSlot} min={1} max={8} />
          <Button action={selected.pinned ? 'UNPIN' : 'PIN'} aria-label="Pin slot" aria-pressed={selected.pinned}
            onClick={() => setPins(pins.map((pin, i) => i === slot - 1 ? !pin : pin))} />
        </div>
        <WheelSelector label="Idea direction" items={items} value={items[slot - 1].id}
          onValueChange={id => setSlot(items.findIndex(item => item.id === id) + 1)} />
      </section>
      <section className="demo-Instrument" aria-label="Scope">
        <div className="demo-Instrument heading">
          <h2 className="demo-Instrument"><Label text="SCOPE" tone="green" om={{ rule: true }} /></h2>
          <label className="demo-Instrument" htmlFor="TAGS"><Label text="TAGS" tone="muted" /></label>
          <Switch id="TAGS" label="TAGS" checked={labels} onCheckedChange={setLabels} />
          <label className="demo-Instrument" htmlFor="SWEEP"><Label text="SWEEP" tone="muted" /></label>
          <Switch id="SWEEP" label="SWEEP" checked={scanning} onCheckedChange={setScanning} />
        </div>
        <Tracking scanning={scanning} labels={labels} />
      </section>
      <section className="demo-Instrument" aria-label="Scanner">
        <div className="demo-Instrument heading">
          <h2 className="demo-Instrument"><Label text="SCANNER" tone="green" om={{ rule: true }} /></h2>
          <Live state="live" />
        </div>
        <Scanner />
      </section>
      <section className="demo-Instrument" aria-label="Status">
        <div className="demo-Instrument heading">
          <h2 className="demo-Instrument"><Label text="STATUS" tone="green" om={{ rule: true }} /></h2>
          <Selector label="Chip treatment" value={treatment} onValueChange={id => setTreatment(id as Treatment)} options={treatments} />
        </div>
        <Channel treatment={treatment} />
      </section>
    </div>
  )
}
