import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Binding, Button, Callout, ChatOutput, Controls, Counter, DataTag, Delta, Encoder,
  EventLanes, Fader, FrequencyTag, Header, Label, Live, Marker, Meter, OptionRow,
  Panel, RangeSelector, Scope, Scrubber, Selector, Sparkline, StateLamp, Status,
  Stepper, Switch, TextInput, Time, TimeAxis, Transport, TriggerPad, Value, useClockFps,
  type FaceKeysReading, type Track, type TransportCommand
} from 'totemui-react'
import { usePrefersReducedMotion } from '../../lib/internal/state.js'
import { useSharedCatalog } from '../shared.js'
import { directions, targets } from '../instrument/data.js'
import Direction from '../instrument/Direction.js'
import { clock, useSweep } from '../motion.js'
import Fps from '../Fps.js'
import Readme from './Readme.js'
import Consoles from './consoles/Consoles.js'
import SpiralPad from './SpiralPad.js'
import './Landing.css'

const scales = [{ id: '1', label: '1×' }, { id: '2', label: '2×' }]
const steps = 32
const faces = ['blue', 'green', 'red', 'pink'] as const
const keys: FaceKeysReading['keys'] = [
  { key: 'J', action: 'KICK', face: 'blue' }, { key: 'I', action: 'SNARE', face: 'green' },
  { key: 'L', action: 'HAT', face: 'red' }, { key: 'K', action: 'CUE', face: 'pink' }
]
const shapes = ['square', 'diamond', 'tick', 'cross'] as const
const patterns = [
  [0, 4, 8, 12, 14, 16, 20, 24, 28, 30],
  [4, 12, 20, 23, 28],
  Array.from({ length: 16 }, (_, i) => 2 * i + 1),
  [2, 10, 18, 26, 31]
]
const seedTracks: Track[] = patterns.map((times, i) => ({
  id: keys[i].key, label: ['KCK', 'SNR', 'HAT', 'CUE'][i],
  events: times.map(time => ({ time, shape: shapes[i], tone: faces[i] }))
}))
const banks = ['A', 'B', 'C'].map(id => ({ id, label: id }))
const seedMix = [[88, 46, 74, 56], [72, 86, 30, 64], [30, 64, 48, 90]]
const seedKnobs = [{ name: 'MIX', value: 76 }, { name: 'PAN', value: 35 }, { name: 'RATE', value: 62 }]

function replace<T>(list: readonly T[], index: number, item: T) {
  return list.map((old, i) => i === index ? item : old)
}

export default function Landing() {
  const reducedMotion = usePrefersReducedMotion()
  const fps = useClockFps(clock)
  const shared = useSharedCatalog({ loop: [8, 28], output: 92, playback: reducedMotion ? 'paused' : 'playing' })
  const [scale, setScale] = useState('1')
  const { angle, observe } = useSweep(shared.active)
  const [tracks, setTracks] = useState(seedTracks)
  const [mix, setMix] = useState(seedMix)
  const [bank, setBank] = useState('A')
  const [knobs, setKnobs] = useState(seedKnobs)
  const [frame, setFrame] = useState(0)
  const [slot, setSlot] = useState(3)
  const [pins, setPins] = useState(() => directions.map((item, i) => i === 2 || !!item.pinned))
  const [looping, setLooping] = useState(true)
  const [message, setMessage] = useState('')
  const [last, setLast] = useState('CUE  /  18.00')

  const bankIndex = banks.findIndex(item => item.id === bank)
  const channels = mix[bankIndex]
  const wheel = directions.map((item, i) => ({ ...item, pinned: pins[i] }))
  const elapsed = Math.floor(shared.playhead)
  const peak = Math.max(...shared.samples)
  const total = tracks.reduce((sum, t) => sum + t.events.length, 0)
  const levels = channels.map((volume, i) =>
    volume * shared.output / 100 * (.8 + .2 * Math.sin(i * 1.8 + frame)) * (knobs[0].value / 100))
  const mixLevel = levels.reduce((sum, level) => sum + level, 0) / levels.length
  const history = shared.samples.map(n => Math.round(n * shared.output / 100))
  const spectrum = Array.from({ length: 82 }, (_, i) => {
    const d = (i - knobs[1].value * .8) / 7
    const envelope = .16 + .7 * Math.exp(-d * d) + .3 * Math.exp(-((d - 4) ** 2))
    return shared.gain * envelope * (.82 + .28 * Math.sin(i * 3.2 + frame * .6))
  })

  // Ticks advance this copy, so a late render never drops one.
  const playhead = useRef(shared.playhead)
  useLayoutEffect(() => { playhead.current = shared.playhead }, [shared.playhead])

  function setPlayhead(value: number) {
    playhead.current = value
    shared.setPlayhead(value)
  }
  function seek(value: number) {
    setPlayhead(Math.max(0, Math.min(steps, value)))
    shared.setPlayback('paused')
  }
  function command(action: TransportCommand) {
    if (action === 'play') {
      if (playhead.current >= steps) setPlayhead(0)
      shared.setPlayback('playing')
    } else if (action === 'stop') {
      setPlayhead(0)
      shared.setPlayback('stopped')
    } else seek(playhead.current + (action === 'back' ? -1 : action === 'forward' ? 1 : 0))
  }
  function hit(i: number) {
    const track = tracks[i]
    const time = Math.round(playhead.current) % steps
    const exists = track.events.some(event => event.time === time)
    const events = exists ? track.events.filter(event => event.time !== time)
      : [...track.events, { time, shape: shapes[i], tone: faces[i] }]
    setTracks(replace(tracks, i, { ...track, events }))
    setLast(keys[i].action + (exists ? '  −  ' : '  +  ') + String(time).padStart(2, '0'))
    if (shared.playback !== 'playing') setPlayhead((time + 1) % steps)
  }
  function addNote() {
    if (!message.trim()) return
    setLast(message.trim())
    setMessage('')
  }

  const advance = useEffectEvent((ms: number) => {
    const next = playhead.current + ms * (knobs[2].value + 1) / 32000
    const [start, end] = shared.loop
    if (looping && next < start) setPlayhead(start)
    else if (looping && next >= end) setPlayhead(start + (next - end) % (end - start))
    else if (next >= steps) seek(steps)
    else setPlayhead(next)
  })
  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.repeat || e.metaKey || e.altKey || e.ctrlKey || e.isComposing ||
        e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    const i = keys.findIndex(k => k.key === e.key.toUpperCase())
    if (i >= 0) hit(i)
  })

  const pulsing = shared.active && !reducedMotion
  useEffect(() => {
    if (pulsing) return clock.subscribe('readout', () => setFrame(frame => frame + 1))
  }, [pulsing])
  const playing = shared.playback === 'playing'
  useEffect(() => {
    if (playing) return clock.subscribe('motion', ms => advance(ms))
  }, [playing])
  useEffect(() => {
    const down = (event: KeyboardEvent) => shortcut(event)
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])
  useEffect(() => { document.title = 'TOTEMui' }, [])

  return <>
    <main className="demo-Landing" style={{ '--demo-scale': scale } as CSSProperties}>
      <header className="demo-Landing line">
        <div className="demo-Landing wordmark"><Value value="TOTEMui" /></div>
        <div className="demo-Landing line marks" aria-hidden="true">
          <Marker shape="cross" tone="blue" /><Marker shape="rise" tone="green" />
          <Marker shape="diamond" tone="red" /><Marker shape="outline" tone="pink" />
        </div>
        <nav className="demo-Landing line">
          <a className="demo-Landing" href="#catalog">CATALOG</a>
          <a className="demo-Landing" href="#recipes">RECIPES</a>
          <a className="demo-Landing" href="#parallax">PARALLAX</a>
          <a className="demo-Landing" href="https://www.figma.com/design/tuosG9NRmJjFBGFJ4oTAMQ" rel="noopener">FIGMA</a>
          <a className="demo-Landing" href="https://github.com/Mario-SO/totemui-react" rel="noopener">GITHUB</a>
        </nav>
        <div className="demo-Landing line settings">
          <Selector label="Demo magnification" options={scales} value={scale} onValueChange={setScale} />
          <Controls palette="" motion={fps + ' FPS'} variants="" layout="inline" motionControl={
            <div className="demo-Landing fps">
              <Fps />
              <span className="demo-Landing" aria-hidden="true"><Marker shape="chevron" tone="paper" /></span>
            </div>
          } />
        </div>
      </header>

      <div className="demo-Landing stage">
        <div className="demo-Landing field">
          <section className="demo-Landing levels stack" aria-label="Levels">
            <Fader label="GAIN" value={shared.gain} onValueChange={shared.setGain}
              om={{
                label: { tone: 'blue', om: { rule: true } }, value: { om: { unit: '%' } }, scale: true,
                history: { samples: shared.samples, min: 0, max: 100, plot: 'filled' }
              }} />
            <Meter value={shared.gain} om={{ peak, threshold: 85, scale: false }} />
            <div className="demo-Landing line spread">
              <Value value={peak} treatment="accent" om={{ prefix: 'PEAK' }} />
              <Delta current={shared.gain} baseline={shared.baseline} />
            </div>
          </section>

          <section className="demo-Landing sequence stack" aria-label="Sequence">
            <div className="demo-Landing line spread">
              <Live state={shared.liveFromPlayback} />
              <Time value={shared.playhead} format="elapsed" />
            </div>
            <EventLanes tracks={tracks} window={[0, steps]} om={{ playhead: { at: shared.playhead } }} />
            <TimeAxis elapsed={shared.playhead} span={steps} ticks="major" />
          </section>

          <section className="demo-Landing play stack" aria-label="Playback">
            <Transport label="Playback" position={shared.playhead} playback={shared.playback} duration={steps} onCommand={command} />
            <Scrubber label="Seek" duration={steps} value={shared.playhead} onValueChange={seek}
              om={{ markers: [{ time: 4, shape: 'diamond' }, { time: 20, shape: 'dot' }] }} />
            <RangeSelector label="Loop range" max={steps} minSpan={1} value={shared.loop} onValueChange={shared.setLoop} om={{ endpoints: true }} />
            <div className="demo-Landing line spread">
              <Switch label="LOOP" checked={looping} onCheckedChange={setLooping} om={{ label: true }} />
              <Counter current={total} total={steps * tracks.length} />
            </div>
          </section>

          <section className="demo-Landing mix stack" aria-label="Mixer">
            <div className="demo-Landing line">
              <Selector label="Bank" options={banks} value={bank} onValueChange={setBank} />
              <Label text="BANK" tone="muted" />
            </div>
            <div className="demo-Landing line bank">
              {channels.map((volume, i) =>
                <div key={i} className="demo-Landing channel">
                  <Label text={'0' + (i + 1)} tone={faces[i]} />
                  <div className="demo-Landing line pair">
                    <Fader label={'Channel ' + (i + 1)} orientation="vertical" value={volume}
                      onValueChange={value => setMix(mix => replace(mix, bankIndex, replace(mix[bankIndex], i, value)))} />
                    <Meter aria-label={'Output ' + (i + 1)} orientation="vertical" fill="segmented"
                      value={levels[i]} om={false}
                      style={i === 0 ? undefined : { '--tt-blue': `var(--tt-${faces[i]})` } as CSSProperties} />
                  </div>
                  <Value value={volume} treatment="plain" />
                </div>)}
            </div>
          </section>

          <section className="demo-Landing knobs line" aria-label="Parameters">
            {knobs.map((knob, i) =>
              <Encoder key={knob.name} label={knob.name} value={knob.value}
                onValueChange={value => setKnobs(knobs => replace(knobs, i, { ...knobs[i], value }))}
                om={{ label: { tone: faces[i + 1] }, value: true }} />)}
          </section>

          <section className="demo-Landing radar" aria-label="Scope" ref={observe}>
            <div className="demo-Landing dial">
              <Scope blips={[...targets.slice(0, 4), { id: 'xy', point: shared.point, kind: 'diamond', tone: 'pink' }]}
                sweep={shared.active ? 'scanning' : 'still'} angle={angle} />
            </div>
            <div className="demo-Landing scan line">
              <Switch label="SCAN" checked={shared.active} onCheckedChange={shared.setActive} />
              <StateLamp state={shared.active ? 'on' : 'off'} />
            </div>
            <div className="demo-Landing tag-x"><DataTag title="X PAN" value={shared.point.x} /></div>
            <div className="demo-Landing tag-y"><DataTag title="Y TILT" value={shared.point.y} state="pinned" /></div>
          </section>

          <section className="demo-Landing position" aria-label="Position">
            <SpiralPad shared={shared} grid={{ om: { quadrants: true } }} />
          </section>

          <section className="demo-Landing wheel stack" aria-label="Idea wheel">
            <Direction items={wheel} slot={slot} onSlotChange={setSlot} />
            <div className="demo-Landing line">
              <Stepper label="Slot" min={1} max={8} value={slot} onValueChange={setSlot} />
              <OptionRow name="PIN" selected={pins[slot - 1]} onSelectedChange={on => setPins(replace(pins, slot - 1, on))} />
            </div>
          </section>

          <section className="demo-Landing spectrum stack" aria-label="Spectrum">
            <Sparkline samples={spectrum} min={0} max={100} plot="bars" om={{ latest: false }} />
            <div className="demo-Landing line spread">
              <FrequencyTag frequency="134.95" state="idle" />
              <FrequencyTag frequency={(110 + knobs[1].value * .32).toFixed(2)} state="live" />
            </div>
          </section>
          <section className="demo-Landing values stack" aria-label="Parameter readings">
            <Panel title="LEVELS">
              <Status items={knobs.map(k => ({ label: k.name, value: k.value }))} treatment="accent" />
            </Panel>
            <Sparkline samples={history} plot="stepped" min={0} max={100} om={false} />
          </section>
          <section className="demo-Landing stereo stack" aria-label="Stereo levels">
            {[100 - knobs[1].value, knobs[1].value].map((pan, i) =>
              <div key={i} className="demo-Landing line">
                <Label text={i ? 'R' : 'L'} tone={i ? 'pink' : 'green'} />
                <Meter aria-label={i ? 'Right' : 'Left'} fill="segmented" value={mixLevel * Math.sqrt(pan / 50)} om={false}
                  style={{ '--tt-blue': i ? 'var(--tt-pink)' : 'var(--tt-green)' } as CSSProperties} />
              </div>)}
          </section>
          <div className="demo-Landing timing"><Callout accent="secondary" lines={['STEP ' + elapsed, 'IN ' + shared.loop[0], 'OUT ' + shared.loop[1]]} /></div>

          <section className="demo-Landing pads line" aria-label="Triggers">
            {keys.map((key, i) =>
              <div key={key.key} className="demo-Landing pad">
                <TriggerPad action={key.action} onHit={() => hit(i)} />
                <Binding input="key" keys={[key.key]} face={key.face} />
              </div>)}
          </section>
          <div className="demo-Landing readings">
            <Header title={`MIX / ${bank}`} om={{ keys: { keys }, status: 'CH 01 – 04', readouts: { simulation: 4, motion: fps } }} />
          </div>
          <section className="demo-Landing output stack" aria-label="Output">
            <Fader label="OUT" value={shared.output} onValueChange={shared.setOutput} om={{ label: true, value: true }} />
            <Meter fill="segmented" value={shared.output} om={{ scale: false }} />
          </section>
          <section className="demo-Landing note stack" aria-label="Notes">
            <TextInput label="Note" placeholder="NOTE" value={message} onValueChange={setMessage} maxLength={18}
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) addNote() }} />
            <div className="demo-Landing line spread">
              <ChatOutput size="compact" highlight="ink" runs={[{ text: last, highlight: 'green' }]} />
              <Button action="SET" disabled={!message.trim()} onClick={addNote} />
            </div>
          </section>
        </div>
      </div>
      <Readme />
    </main>

    <Consoles />
  </>
}
