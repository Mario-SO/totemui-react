import { useEffect, useState, type SubmitEvent } from 'react'
import {
  Button, Callout, ChatOutput, Encoder, EventLanes, Fader, Grid, Label, Live, MovementTrail, OptionRow, Panel,
  Selector, Stepper, Switch, TextInput, TimeAxis, Value, XYPad,
  type ChatOutputReading, type GridReading, type Point, type SwitchReading, type Track
} from 'totemui-react'
import Instrument from './instrument/Instrument.js'
import { movement, response } from './example.js'
import { clock } from './motion.js'
import Budget from './recipes/Budget.js'
import ChannelStrip from './recipes/ChannelStrip.js'
import ParameterMonitor from './recipes/ParameterMonitor.js'
import PerformancePad from './recipes/PerformancePad.js'
import SampleEditor from './recipes/SampleEditor.js'
import Trace from './recipes/Trace.js'
import './Recipes.css'

const highlights = ['marker', 'ink', 'off'].map(id => ({ id, label: id.toUpperCase() }))
const systems = [{ id: 'cartesian', label: 'XY' }, { id: 'polar', label: 'POLAR' }]
const displays = [{ id: 'grid', label: 'PLOT' }, { id: 'coordinates', label: 'PAIR' }, { id: 'both', label: 'BOTH' }]
const range = { min: -64, max: 64 }
const initial = [38, 42, 32, 35, 48, 52, 45, 45, 60, 80, 68, 35, 18, 25, 40, 45, 35, 50, 60, 52, 65, 90, 78, 62, 65, 55, 60, 70]
const tracks: Track[] = [
  { id: 'kick', label: 'KCK', events: [4, 12, 20, 28, 36, 44, 52].map(time => ({ time, shape: 'square' })) },
  { id: 'snare', label: 'SNR', events: [8, 16, 32, 40, 56].map(time => ({ time, shape: 'dot' })) },
  { id: 'hat', label: 'HAT', events: Array.from({ length: 29 }, (_, i) => ({
    time: 2 * (i + 1), shape: 'tick', detail: i % 4 !== 3
  })) },
  { id: 'cue', label: 'CUE', events: [12, 36, 53].map(time => ({ time, shape: 'dot', tone: 'green' })) }
]

const title = (text: string, signal = false) =>
  <h2 className="demo-Recipes"><Label text={text} tone={signal ? 'blue' : 'green'} om={{ rule: true }} /></h2>

const settingLabel = (r: SwitchReading) =>
  <label className="demo-Recipes" htmlFor={r.label}><Label text={r.label} tone="muted" /></label>

export default function Recipes({ resetCount = 0, anchor }: { resetCount?: number; anchor?: string }) {
  const [samples, setSamples] = useState<readonly number[]>(initial)
  const gain = samples[samples.length - 1]
  const [output, setOutput] = useState(50)
  const [used, setUsed] = useState(700)
  const [monitor, setMonitor] = useState(true)
  const [highlight, setHighlight] = useState<ChatOutputReading['highlight']>('marker')
  const [reading, setReading] = useState(false)
  const [sparse, setSparse] = useState(false)
  const [looping, setLooping] = useState(true)
  const [position, setPosition] = useState(24)
  const [instruction, setInstruction] = useState('Use shorter steps.')
  const [submitted, setSubmitted] = useState<string>()
  const [sentAt, setSentAt] = useState(() => new Date('2026-12-19T13:04:32Z'))
  const [appliedAt, setAppliedAt] = useState<Date | undefined>(() => new Date('2026-12-19T13:04:41.100Z'))
  const [cursor, setCursor] = useState(13.3)
  const [revealed, setRevealed] = useState(response.length)
  const replaying = revealed < response.length
  const pending = !!submitted && !appliedAt
  const [points, setPoints] = useState(movement)
  const point = points[points.length - 1]
  const [system, setSystem] = useState<GridReading['system']>('cartesian')
  const [display, setDisplay] = useState<GridReading['display']>('both')
  const [plot, setPlot] = useState(false)
  const [overlay, setOverlay] = useState(false)
  const [solid, setSolid] = useState(false)
  const [content, setContent] = useState(true)
  const [third, setThird] = useState(true)
  const path = solid ? 'solid' : 'fading'

  function setGain(value: number) {
    setSamples(samples => value === samples[samples.length - 1] ? samples : [...samples.slice(1), value])
  }
  function move(next: Point) {
    setPoints(points => {
      const last = points[points.length - 1]
      return next.x === last.x && next.y === last.y ? points : [...points.slice(1), next]
    })
  }
  function send(event: SubmitEvent) {
    event.preventDefault()
    if (!instruction.trim() || pending) return
    setSubmitted(instruction.trim())
    setSentAt(new Date())
    setAppliedAt(undefined)
    setCursor(0)
  }
  function acknowledge() {
    const now = new Date()
    setAppliedAt(now)
    setCursor((now.getTime() - sentAt.getTime()) / 1000 + 1)
    setRevealed(0)
  }

  useEffect(() => {
    if (!pending) return
    return clock.subscribe('motion', () => setCursor((Date.now() - sentAt.getTime()) / 1000))
  }, [pending, sentAt])
  useEffect(() => {
    if (!replaying) return
    return clock.subscribe('readout', () => setRevealed(count => count + 1))
  }, [replaying])
  useEffect(() => {
    if (!anchor) return
    queueMicrotask(() => document.getElementById(anchor)?.scrollIntoView())
  }, [anchor])

  const previewTrail = () => <MovementTrail points={points} path={path} />
  const previewGrid = () =>
    <Grid point={point} system={system} display={display} xRange={range} yRange={range} om={{ point: true }} />
  const trace = () =>
    <Trace sentAt={sentAt} appliedAt={appliedAt} cursor={cursor} instruction={submitted ?? instruction}
      window={[-2, Math.max(15.3, cursor + 2)]} excerpt="Play a click…" />

  return (
    <div className="demo-Recipes recipes-view">
      <div className="demo-Recipes recipes">
        <section className="demo-Recipes" aria-label="Channel strip">
          <div className="demo-Recipes heading">
            {title('Channel strip', true)}
            <Live state={!monitor ? 'offline' : output === 0 ? 'held' : 'live'} />
          </div>
          <ChannelStrip gain={gain} onGainChange={setGain} monitor={monitor} onMonitorChange={setMonitor}
            samples={samples} output={output} />
          <Fader label="OUTPUT" value={output} onValueChange={setOutput} om={{ label: true, value: { om: { unit: '%' } } }} />
        </section>
        <section className="demo-Recipes" aria-label="Performance pad">
          <div className="demo-Recipes heading">{title('Performance pad', true)}</div>
          <PerformancePad key={resetCount} />
        </section>
        <section className="demo-Recipes" aria-label="Budget">
          <div className="demo-Recipes heading">
            {title('Budget')}
            <Stepper label="Tokens" value={used} onValueChange={setUsed} min={0} max={1000} step={100} defaultValue={700} />
          </div>
          <div className="demo-Recipes budgets">
            <Budget used={used} total={1000} />
            <Budget used={900} total={1000} />
          </div>
        </section>
        <section className="demo-Recipes" aria-label="Parameter monitor">
          <div className="demo-Recipes heading">{title('Parameter monitor')}</div>
          <div className="demo-Recipes parameter">
            <ParameterMonitor label="GAIN" baseline={60} samples={samples} window={samples === initial ? 10 : undefined} />
            <Encoder label="Gain encoder" value={gain} onValueChange={setGain} />
          </div>
        </section>
      </div>

      <div className="demo-Recipes recipes timeline">
        <section className="demo-Recipes" aria-label="Sample editor">
          <div className="demo-Recipes heading">
            {title('Sample editor', true)}
            <Switch id="LOOP" label="LOOP" checked={looping} onCheckedChange={setLooping} leading={settingLabel} />
          </div>
          <SampleEditor key={resetCount} position={position} onPositionChange={setPosition} looping={looping} />
        </section>
        <section className="demo-Recipes" aria-label="Event lanes">
          <div className="demo-Recipes heading">
            {title('Event lanes')}
            <Switch id="SPARSE" label="SPARSE" checked={sparse} onCheckedChange={setSparse} leading={settingLabel} />
          </div>
          <EventLanes tracks={tracks} window={[0, 60]} density={sparse ? 'sparse' : 'full'} om={{ playhead: { at: position } }} />
          <div className="demo-Recipes axis"><TimeAxis elapsed={position} span={60} ticks="major" /></div>
        </section>
      </div>

      <div className="demo-Recipes recipes spatial" id="position">
        <section className="demo-Recipes" aria-label="XY pad">
          <div className="demo-Recipes heading">
            {title('XY pad', true)}
            <Switch id="GRID" label="GRID" checked={plot} onCheckedChange={setPlot} leading={settingLabel} />
            <Switch id="SOLID" label="SOLID" checked={solid} onCheckedChange={setSolid} leading={settingLabel} />
          </div>
          <div className="demo-Recipes positions">
            <XYPad label="Position" value={point} onValueChange={move} xLabel="X PAN" yLabel="Y TILT"
              om={{ axisLabels: true, grid: plot, coordinates: true, trail: overlay && { points, path } }} />
            <OptionRow name="MOVEMENT TRAIL" selected={overlay} onSelectedChange={setOverlay} om={{ preview: previewTrail }} />
          </div>
        </section>
        <section className="demo-Recipes" aria-label="Grid">
          <div className="demo-Recipes heading">
            {title('Grid')}
            <Selector label="System" options={systems} value={system}
              onValueChange={id => setSystem(id as GridReading['system'])} />
          </div>
          <Selector label="Display" options={displays} value={display}
            onValueChange={id => setDisplay(id as GridReading['display'])} om={{ preview: previewGrid }} />
        </section>
        <section className="demo-Recipes" aria-label="Panel">
          <div className="demo-Recipes heading">
            {title('Panel')}
            <Switch id="CONTENT" label="CONTENT" checked={content} onCheckedChange={setContent} leading={settingLabel} />
          </div>
          <div className="demo-Recipes positions">
            <Panel title="PAN" om={{ content }}><Value value={point.x} treatment="plain" /></Panel>
            <Panel title="TILT" titleStyle="caption" om={{ content }}><Value value={point.y} treatment="plain" /></Panel>
          </div>
        </section>
        <section className="demo-Recipes" aria-label="Callout">
          <div className="demo-Recipes heading">
            {title('Callout')}
            <Switch id="THIRD" label="THIRD" checked={third} onCheckedChange={setThird} leading={settingLabel} />
          </div>
          <div className="demo-Recipes positions">
            {(['neutral', 'signal', 'secondary'] as const).map(accent =>
              <Callout key={accent} accent={accent} lines={['SIG 35', 'SNR -7', 'DUR 6.9s']} om={{ third }} />)}
          </div>
        </section>
      </div>

      <Instrument key={resetCount} />

      <div className="demo-Recipes recipes text">
        <section className={'demo-Recipes' + (reading ? ' reading' : '')} aria-label="Chat output">
          <div className="demo-Recipes heading">
            {title('Chat output')}
            <Selector label="Highlight" options={highlights} value={highlight}
              onValueChange={id => setHighlight(id as ChatOutputReading['highlight'])} />
            <Button action={reading ? 'SM' : 'LG'} aria-label={(reading ? 'SM' : 'LG') + ' Large text'} aria-pressed={reading}
              onClick={() => setReading(!reading)} />
          </div>
          <ChatOutput runs={response.slice(0, revealed)} size={reading ? 'reading' : 'compact'} highlight={highlight}
            om={{ header: 'TOTEMUI', time: 12, streaming: replaying }} />
        </section>
        <section className="demo-Recipes" aria-label="Trace">
          <form className="demo-Recipes" onSubmit={send}>
            <div className="demo-Recipes heading">
              {title('Trace', true)}
              {pending
                ? <Button key="apply" action="APPLY" onClick={acknowledge} />
                : <Button key="send" type="submit" action="SEND" disabled={!instruction.trim()} />}
            </div>
            <section className="demo-Recipes" aria-label="Text input">
              <TextInput label="Message" name="message" value={instruction} onValueChange={setInstruction} required
                placeholder="Enter a message" om={{ trace }} />
            </section>
          </form>
        </section>
      </div>
    </div>
  )
}
