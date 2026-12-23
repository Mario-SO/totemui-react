import { useState } from 'react'
import {
  Fader, Label, Layer, Meter, ParallaxContext, Selector, Sparkline, Switch, Value, XYPad,
  type ParallaxInput, type Point, type SwitchReading
} from 'totemui-react'
import ChannelStrip from './recipes/ChannelStrip.js'
import { clock } from './motion.js'
import './ParallaxTrial.css'

const sources = [
  { id: 'pointer', label: 'POINTER' },
  { id: 'manual', label: 'MANUAL' },
  { id: 'tilt', label: 'TILT' },
  { id: 'pad', label: 'PAD' }
]
const depths = [
  { id: 'half', label: 'HALF' },
  { id: 'full', label: 'FULL' }
]
const modes = [
  { id: 'compare', label: 'COMPARE' },
  { id: 'still', label: 'STILL' },
  { id: 'decor', label: 'DECOR' },
  { id: 'live', label: 'LIVE' }
]
const initial = [38, 42, 32, 35, 48, 52, 45, 45, 60, 80, 68, 35, 18, 25, 40, 45, 35, 50, 60, 52, 65, 90, 78, 62, 65, 55, 60, 70]
const output = 50
const travel = 4
const manual = { x: 0.6, y: -0.4 }

const settingLabel = (r: SwitchReading) =>
  <label className="demo-ParallaxTrial" htmlFor={r.label}><Label text={r.label} tone="muted" /></label>

const marks = (
  <div className="demo-ParallaxTrial marks" aria-hidden="true">
    <span className="demo-ParallaxTrial tick nw" />
    <span className="demo-ParallaxTrial tick ne" />
    <span className="demo-ParallaxTrial tick sw" />
    <span className="demo-ParallaxTrial tick se" />
  </div>
)

export default function ParallaxTrial() {
  const [samples, setSamples] = useState<readonly number[]>(initial)
  const gain = samples[samples.length - 1]
  const [monitor, setMonitor] = useState(true)
  const [motion, setMotion] = useState(true)
  const [source, setSource] = useState('pointer')
  const [depth, setDepth] = useState('full')
  const [mode, setMode] = useState('compare')
  const [pad, setPad] = useState<Point>({ x: 0, y: 0 })

  const back = depth === 'half' ? -0.5 : -1
  const front = depth === 'half' ? 0.5 : 1
  const controlDepth = depth === 'half' ? 0.5 : 1
  const switchDepth = depth === 'half' ? 0.25 : 0.5
  const sparkDepth = depth === 'half' ? -0.25 : -0.5
  const meterDepth = depth === 'half' ? -0.5 : -1
  const input: ParallaxInput = source === 'manual' ? { source: 'manual', x: manual.x, y: manual.y }
    : source === 'tilt' ? 'tilt'
      : source === 'pad' ? { source: 'pad', x: pad.x, y: pad.y }
        : 'pointer'
  const showStill = mode === 'compare' || mode === 'still'
  const showDecor = mode === 'compare' || mode === 'decor'
  const showLive = mode === 'compare' || mode === 'live'

  function setGain(value: number) {
    setSamples(samples => value === samples[samples.length - 1] ? samples : [...samples.slice(1), value])
  }

  const liveStrip = (
    <div className="demo-ParallaxTrial strip">
      <div className="demo-ParallaxTrial gain">
        <Layer d={controlDepth} interactive>
          <Fader label="GAIN" aria-label="Interactive channel gain" value={gain} onValueChange={setGain}
            om={{ label: true, value: { om: { unit: '%' } }, scale: true }} />
        </Layer>
        <Layer d={sparkDepth} interactive>
          <Sparkline samples={samples} om={{ latest: false }} />
        </Layer>
      </div>
      <div className="demo-ParallaxTrial monitor">
        <Layer d={switchDepth} interactive>
          <Switch label="INTERACTIVE MONITOR" checked={monitor} onCheckedChange={setMonitor} om={{ label: true, state: true }} />
        </Layer>
        <Layer d={meterDepth} interactive>
          <div className="demo-ParallaxTrial level">
            <Label text="OUTPUT" tone="muted" />
            <div className="demo-ParallaxTrial reading">
              <Meter value={output} aria-label="Interactive channel output" om={{ scale: false, peak: 90 }} />
              <Value treatment="plain" value={output} om={{ unit: '%' }} />
            </div>
          </div>
        </Layer>
      </div>
    </div>
  )

  return (
    <section className="demo-ParallaxTrial trial" id="parallax" aria-label="Parallax trial">
      <div className="demo-ParallaxTrial heading">
        <h2 className="demo-ParallaxTrial"><Label text="PARALLAX" tone="green" om={{ rule: true }} /></h2>
        <Switch id="MOTION" label="MOTION" checked={motion} onCheckedChange={setMotion} leading={settingLabel} />
        <Selector label="View" options={modes} value={mode} onValueChange={setMode} />
        <Selector label="Input" options={sources} value={source} onValueChange={setSource} />
        <Selector label="Depth" options={depths} value={depth} onValueChange={setDepth} />
      </div>

      <p className="demo-ParallaxTrial note">Still keeps every part fixed. Decorative moves only the backdrop and marks. Live puts Channel Strip controls and readouts on separate interactive layers. Drag the live gain fader or toggle its switch; pointer math stays on the stationary parent.</p>

      {source === 'pad' &&
        <XYPad label="Parallax pad" value={pad} onValueChange={setPad} xLabel="X" yLabel="Y" om={{ axisLabels: true, coordinates: true }} />}

      <div className={'demo-ParallaxTrial pair' + (mode === 'compare' ? ' compare' : '')}>
        {showStill &&
          <div className="demo-ParallaxTrial copy" data-parallax-copy="still">
            <Label text="STILL" tone="muted" />
            <div className="demo-ParallaxTrial frame">
              <div className="demo-ParallaxTrial backdrop" aria-hidden="true" />
              <ChannelStrip gain={gain} onGainChange={setGain} monitor={monitor} onMonitorChange={setMonitor}
                samples={samples} output={output} />
              {marks}
            </div>
          </div>}

        {showDecor &&
          <div className="demo-ParallaxTrial copy" data-parallax-copy="decor">
            <Label text="DECORATIVE" tone="muted" />
            <div className="demo-ParallaxTrial frame moving">
              <ParallaxContext clock={clock} travel={travel} disabled={!motion} input={input}>
                <Layer d={back}>
                  <div className="demo-ParallaxTrial backdrop" />
                </Layer>
                <ChannelStrip gain={gain} onGainChange={setGain} monitor={monitor} onMonitorChange={setMonitor}
                  samples={samples} output={output} />
                <Layer d={front}>
                  {marks}
                </Layer>
              </ParallaxContext>
            </div>
          </div>}

        {showLive &&
          <div className="demo-ParallaxTrial copy" data-parallax-copy="live">
            <Label text="INTERACTIVE" tone="muted" />
            <div className="demo-ParallaxTrial frame moving live">
              <ParallaxContext clock={clock} travel={travel} disabled={!motion} input={input}>
                <Layer d={back}>
                  <div className="demo-ParallaxTrial backdrop" />
                </Layer>
                {liveStrip}
                <Layer d={front}>
                  {marks}
                </Layer>
              </ParallaxContext>
            </div>
          </div>}
      </div>
    </section>
  )
}
