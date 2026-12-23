import {
  Chip, Encoder, EventLanes, Fader, Header, Layer, Meter, Panel, ParallaxContext, Playhead, Scope,
  Scrubber, Sparkline, StateLamp, Stepper, Switch, TimeAxis, Transport, TriggerPad, Value, useClockFps,
  type FaceKeysReading, type LaneEvent, type ScopeBlip, type Track, type TransportCommand
} from 'totemui-react'
import { cx } from '../../../lib/internal/part.js'
import { clock } from '../../motion.js'
import { consoleKeys, noise, useConsoleMotion, useConsoleState } from './motion.js'
import './Sequencer.css'

const voices = ['KICK', 'SNARE', 'HAT', 'BASS', 'LEAD'] as const
const lanes = ['KCK', 'SNR', 'HAT', 'BAS', 'LED'] as const
const faces = ['red', 'pink', 'blue', 'green', 'paper'] as const
const shapes = ['square', 'diamond', 'tick', 'bar', 'plus'] as const
const kinds = ['diamond', 'plus', 'tick', 'dot', 'cross'] as const
const keys: FaceKeysReading['keys'] = [
  { key: 'Z', action: 'KICK', face: 'red' }, { key: 'X', action: 'SNARE', face: 'pink' },
  { key: 'C', action: 'HAT', face: 'blue' }, { key: 'V', action: 'BASS', face: 'green' },
  { key: 'B', action: 'LEAD', face: 'blue' }
]
const steps = 16
const seed = ['1000100010001010', '0000100000001000', '1010101110101011', '1001001000100100', '0000001000010010']

const initial = {
  pattern: seed.map(row => [...row].map(c => c === '1')),
  playback: 'playing' as 'playing' | 'paused' | 'stopped',
  position: 0,
  bpm: 124,
  swing: 12,
  octave: 0,
  cutoff: 62,
  resonance: 34,
  drive: 28,
  lfo: 40,
  decay: 45,
  levels: [82, 64, 48, 76, 58],
  sync: true,
  bypass: false,
  arp: false,
  rec: false,
  envelopes: [0, 0, 0, 0, 0],
  last: -1,
  phase: 0
}
type State = typeof initial

function timing({ position, bpm }: Pick<State, 'position' | 'bpm'>) {
  const stepLength = 15 / bpm
  return {
    stepLength,
    duration: stepLength * steps,
    step: Math.floor(position / stepLength + 1e-6) % steps,
    progress: position / stepLength
  }
}

function replace<T>(list: readonly T[], index: number, item: T) {
  return list.map((old, i) => i === index ? item : old)
}

function setCell(pattern: State['pattern'], voice: number, step: number, on: boolean) {
  return replace(pattern, voice, replace(pattern[voice], step, on))
}

function waveform({ phase, lfo, octave, drive, bypass, cutoff, resonance, envelopes }: State) {
  const out: number[] = []
  const mod = 1 + Math.sin(phase * (.5 + lfo / 20)) * lfo / 200
  const ratio = Math.pow(2, octave)
  let y = 0, v = 0
  for (let i = 0; i < 64; i++) {
    const saw = ((i * ratio * 3 / 64) % 1) * 2 - 1
    const driven = Math.tanh(saw * (1 + drive / 12))
    if (bypass) { out.push(Math.round(50 + saw * 40)); continue }
    const f = Math.min(.95, cutoff / 100 * mod)
    v = v * (resonance / 105) + (driven - y) * f
    y += v
    out.push(Math.round(Math.max(0, Math.min(100, 50 + y * 36 * (.4 + envelopes[3] * .6 + envelopes[4] * .4)))))
  }
  return out
}

export default function Sequencer() {
  const fps = useClockFps(clock)
  const [state, edit, get] = useConsoleState(initial)
  const {
    pattern, playback, position, bpm, swing, octave, cutoff, resonance, drive, lfo, decay,
    levels, sync, bypass, arp, rec, envelopes
  } = state
  const playing = playback === 'playing'
  const { stepLength, duration, step, progress } = timing({ position, bpm })
  const tracks = voices.map((id, v): Track => ({
    id, label: lanes[v],
    events: pattern[v].flatMap((on, s): LaneEvent[] =>
      on ? [{ time: s, shape: shapes[v], tone: s === step && playing ? 'pink' : faces[v] }] : [])
  }))
  const channel = envelopes.map((e, v) => Math.round(e * levels[v]))
  const left = Math.min(100, Math.round(channel[0] * .8 + channel[1] * .6 + channel[2] * .3 + channel[3] * .7 + channel[4] * .4))
  const right = Math.min(100, Math.round(channel[0] * .8 + channel[1] * .5 + channel[2] * .6 + channel[3] * .5 + channel[4] * .7))
  const wave = waveform(state)
  const orbit = voices.map((id, v): ScopeBlip => {
    const a = (step / steps + v / voices.length) * Math.PI * 2
    const r = 12 + channel[v] * .48
    return {
      id, kind: kinds[v], tone: envelopes[v] > .5 ? faces[v] : 'muted',
      point: { x: Math.round(Math.sin(a) * r), y: Math.round(Math.cos(a) * r) }, tag: envelopes[v] > .8 ? id : undefined
    }
  })

  const observe = useConsoleMotion(playing, dt => {
    const now = get()
    const phase = now.phase + dt
    const position = (now.position + dt) % timing(now).duration
    const { step, progress } = timing({ position, bpm: now.bpm })
    let { last, pattern, envelopes } = now
    const swung = step % 2 ? Math.max(0, progress - step - now.swing / 200) : 1
    if (step !== last && swung > 0) {
      last = step
      if (now.arp && step % 2 === 0) pattern = setCell(pattern, 4, (step + 3) % steps, noise(step, phase) > .45)
      envelopes = envelopes.map((e, v) => pattern[v][step] ? 1 : e)
    }
    const fall = Math.pow(.02, dt / (.05 + now.decay / 160))
    edit({ phase, position, last, pattern, envelopes: envelopes.map(e => e * fall) })
  })

  function command(cmd: TransportCommand) {
    if (cmd === 'play') edit({ playback: 'playing' })
    else if (cmd === 'pause') edit({ playback: 'paused' })
    else if (cmd === 'stop') edit({ playback: 'stopped', position: 0, last: -1 })
    else {
      const now = get()
      const { duration, stepLength } = timing(now)
      edit({ position: Math.max(0, Math.min(duration - .001, now.position + (cmd === 'forward' ? 4 : -4) * stepLength)) })
    }
  }

  function toggle(v: number, s: number) {
    const { pattern } = get()
    edit({ pattern: setCell(pattern, v, s, !pattern[v][s]) })
  }

  function hit(v: number) {
    const now = get()
    edit({ envelopes: replace(now.envelopes, v, 1) })
    if (!now.rec) return
    const { step, progress } = timing(now)
    toggle(v, now.sync ? step : Math.round(progress) % steps)
  }

  return (
    <section className="demo-Sequencer console" id="console-sequencer" aria-labelledby="sequencer-title"
      tabIndex={-1} ref={observe} onKeyDown={consoleKeys(keys, hit)}>
      <div className="demo-Sequencer masthead">
        <h2 className="demo-Sequencer" id="sequencer-title"><span className="demo-Sequencer">03</span> MODULAR SYNTH / SEQUENCER</h2>
        <Header title="PATTERN A1" om={{
          keys: { keys }, status: `${bpm} BPM  /  STEP ${String(step + 1).padStart(2, '0')}  /  ${rec ? 'REC' : 'PLAY'}`,
          readouts: { simulation: 15, motion: fps }
        }} />
      </div>

      <div className="demo-Sequencer deck">
        <Panel style={{ gridArea: 'steps' }} title={`STEPS / ${rec ? 'WRITE' : 'EDIT'}`}>
          <div className="demo-Sequencer cells" role="group" aria-label="Step pattern">
            {voices.map((voice, v) =>
              <div key={voice} className="demo-Sequencer cell-row">
                <span className="demo-Sequencer voice">{lanes[v]}</span>
                {pattern[v].map((on, s) =>
                  <button key={s} className={cx('demo-Sequencer cell', on && 'on', s === step && 'now', s % 4 === 0 && 'bar')}
                    aria-label={`${voice} step ${s + 1}`} aria-pressed={on} onClick={() => toggle(v, s)} />)}
              </div>)}
            <div className="demo-Sequencer cell-row lamps">
              <span className="demo-Sequencer voice" />
              {Array.from({ length: steps }, (_, s) =>
                <span key={s} className="demo-Sequencer lamp">
                  <StateLamp state={s === step ? (playing ? 'on' : 'pending') : 'off'} om={false} />
                </span>)}
            </div>
            <div className="demo-Sequencer track">
              <span className="demo-Sequencer head" style={{ left: `calc(${step} * var(--cell) + var(--cell) / 2 - 24px)` }}>
                <Playhead treatment="overlay" om={{ now: playing }} />
              </span>
            </div>
          </div>
        </Panel>

        <Panel style={{ gridArea: 'pads' }} title="PADS">
          <div className="demo-Sequencer cx-pads five">
            {voices.map((voice, v) =>
              <TriggerPad key={voice} action={voice} onHit={() => hit(v)}
                om={{ binding: { input: 'key', keys: [keys[v].key], face: keys[v].face } }} />)}
          </div>
        </Panel>

        <Panel style={{ gridArea: 'lanes' }} title="LANES">
          <EventLanes tracks={tracks} window={[-.5, steps - .5]} om={{ labels: true, playhead: { at: progress - .5, om: { now: false } } }} />
          <TimeAxis elapsed={position} span={Math.ceil(duration)} ticks="major" />
        </Panel>

        <Panel style={{ gridArea: 'voice' }} title="FILTER">
          <div className="demo-Sequencer cx-row cx-top encoders">
            <Encoder label="CUT" value={cutoff} onValueChange={cutoff => edit({ cutoff })} om={{ label: true, value: true }} />
            <Encoder label="RES" value={resonance} onValueChange={resonance => edit({ resonance })} max={95} om={{ label: true, value: true }} />
            <Encoder label="DRV" value={drive} onValueChange={drive => edit({ drive })} om={{ label: true, value: true }} />
            <Encoder label="LFO" value={lfo} onValueChange={lfo => edit({ lfo })} om={{ label: true, value: true }} />
            <Encoder label="DEC" value={decay} onValueChange={decay => edit({ decay })} om={{ label: true, value: true }} />
          </div>
          <Sparkline samples={wave} min={0} max={100} plot="stepped" om={{ latest: true }} />
        </Panel>

        <Panel style={{ gridArea: 'scope' }} title="ORBIT">
          <ParallaxContext clock={clock} travel={3} disabled={!playing}>
            <div className="demo-Sequencer stack">
              <Layer d={-1}><div className="demo-Sequencer depth" /></Layer>
              <Layer d={1}><Scope blips={orbit} sweep="scanning" angle={(step / steps) * 360} om={{ tags: true }} /></Layer>
            </div>
          </ParallaxContext>
          <Value value={left + right} treatment="accent" om={{ prefix: 'SUM', unit: 'VU' }} />
        </Panel>

        <Panel style={{ gridArea: 'mixer' }} title="MIX">
          <div className="demo-Sequencer cx-row cx-top mix-row">
            {voices.map((voice, v) =>
              <div key={voice} className="demo-Sequencer cx-row cx-top channel">
                <Fader label={lanes[v]} orientation="vertical" value={levels[v]}
                  onValueChange={level => edit({ levels: replace(get().levels, v, level) })} om={{ label: true, value: true }} />
                <Meter value={channel[v]} orientation="vertical" fill="segmented" om={{ scale: false }} aria-label={voice + ' level'} />
              </div>)}
            <div className="demo-Sequencer cx-row cx-top channel">
              <Meter value={left} orientation="vertical" fill="segmented" om={{ peak: Math.max(left, right), scale: false }} aria-label="Left output" />
              <Meter value={right} orientation="vertical" fill="segmented" om={{ peak: Math.max(left, right), scale: false }} aria-label="Right output" />
            </div>
          </div>
        </Panel>

        <Panel style={{ gridArea: 'transport' }} title="XPORT">
          <Transport label="Pattern transport" playback={playback} position={position} duration={duration} onCommand={command}
            om={{ status: true, clock: true, progress: true }} />
          <Scrubber label="Pattern position" value={position} onValueChange={position => edit({ position })} duration={duration}
            step={stepLength} om={{ timecode: true, scale: false }} />
          <div className="demo-Sequencer cx-col">
            <Stepper label="BPM" value={bpm} onValueChange={bpm => edit({ bpm })} min={60} max={200} defaultValue={124}
              om={{ label: true, delta: { baseline: 124 } }} />
            <Stepper label="SWING" value={swing} onValueChange={swing => edit({ swing })} min={0} max={60} step={4} defaultValue={12} om={{ label: true }} />
            <Stepper label="OCT" value={octave} onValueChange={octave => edit({ octave })} min={-2} max={2} defaultValue={0} om={{ label: true }} />
          </div>
        </Panel>

        <Panel style={{ gridArea: 'mode' }} title="MODE">
          <div className="demo-Sequencer cx-col">
            <Switch label="SYNC" checked={sync} onCheckedChange={sync => edit({ sync })} om={{ label: true, state: true }} />
            <Switch label="BYPASS" checked={bypass} onCheckedChange={bypass => edit({ bypass })} om={{ label: true, state: true }} />
            <Switch label="ARP" checked={arp} onCheckedChange={arp => edit({ arp })} om={{ label: true, state: true }} />
            <Switch label="REC" checked={rec} onCheckedChange={rec => edit({ rec })} om={{ label: true, state: true }} />
          </div>
          <div className="demo-Sequencer patch">
            <Chip label="OSC" value={'SAW' + (octave >= 0 ? '+' : '') + octave} treatment="inverse" />
            <Chip label="VCF" value={bypass ? 'BYP' : 'LP24'} treatment={bypass ? 'plain' : 'accent'} />
            <Chip label="LFO" value={String(lfo)} />
            <Chip label="ENV" value={'D' + decay} />
            <Chip label="STEP" value={String(step + 1).padStart(2, '0') + '/16'} />
            <Chip label="ARP" value={arp ? 'ON' : 'OFF'} treatment={arp ? 'accent' : 'plain'} />
          </div>
        </Panel>
      </div>
    </section>
  )
}
