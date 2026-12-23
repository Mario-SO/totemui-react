import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  Button, Encoder, Envelope, Label, Meter, Panel, Piano, Selector, StepGrid, Stepper, Transport, Value, Waveform,
  type EnvelopeShape, type StepPattern
} from 'totemui-react'
import { useTicker, useWidth } from './hooks.js'

type Patch = { wave: string; cutoff: number; resonance: number; volume: number; envelope: EnvelopeShape }
type Voice = { oscillator: OscillatorNode; gain: GainNode; release: number }
type Engine = { context: AudioContext; filter: BiquadFilterNode; master: GainNode; analyser: AnalyserNode; voices: Map<string, Voice> }

const waves = [{ id: 'sine', label: 'SIN' }, { id: 'triangle', label: 'TRI' }, { id: 'sawtooth', label: 'SAW' }, { id: 'square', label: 'SQR' }]
const notes = [{ id: '72', label: 'C5', note: 72 }, { id: '67', label: 'G4', note: 67 }, { id: '63', label: 'D#4', note: 63 }, { id: '60', label: 'C4', note: 60 }]
const tones = ['pink', 'blue', 'green', 'red'] as const
const riff: StepPattern = ['0010000100100001', '0100100001001000', '0001001000010010', '1000010010000100'].map(row => [...row].map(cell => cell === '1'))
const silent: StepPattern = riff.map(row => row.map(() => false))
/** The home row plays white keys, as in most music software. */
const typed: Record<string, number> = { KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72 }

function start(patch: Patch): Engine {
  const context = new AudioContext()
  const filter = context.createBiquadFilter()
  const master = context.createGain()
  const analyser = context.createAnalyser()
  analyser.fftSize = 1024
  // Chords add up, so a compressor keeps them from clipping.
  filter.connect(master).connect(context.createDynamicsCompressor()).connect(analyser).connect(context.destination)
  const engine = { context, filter, master, analyser, voices: new Map<string, Voice>() }
  tune(engine, patch)
  return engine
}
function tune({ context, filter, master }: Engine, { cutoff, resonance, volume }: Patch) {
  filter.frequency.setTargetAtTime(cutoff, context.currentTime, .01)
  filter.Q.setTargetAtTime(resonance / 5, context.currentTime, .01)
  master.gain.setTargetAtTime((volume / 100) ** 2 * 2, context.currentTime, .01)
}
function noteOn({ context, filter }: Engine, { wave, envelope }: Patch, note: number, velocity: number, at = context.currentTime): Voice {
  const oscillator = new OscillatorNode(context, { type: wave as OscillatorType, frequency: 440 * 2 ** ((note - 69) / 12) })
  const gain = new GainNode(context, { gain: 0 })
  const peak = velocity * .6
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(peak, at + Math.max(.002, envelope.attack))
  gain.gain.setTargetAtTime(peak * envelope.sustain, at + envelope.attack, Math.max(.001, envelope.decay / 3))
  oscillator.connect(gain).connect(filter)
  oscillator.start(at)
  return { oscillator, gain, release: envelope.release }
}
function noteOff({ context }: Engine, { oscillator, gain, release }: Voice, at = context.currentTime) {
  gain.gain.cancelAndHoldAtTime?.(at)
  gain.gain.setTargetAtTime(0, at, Math.max(.003, release / 4))
  oscillator.stop(at + release * 1.5 + .05)
}

/** A playable synth. The sound is real: Web Audio starts with the first note. */
export default function Synth() {
  const [patch, setPatch] = useState<Patch>({
    wave: 'sawtooth', cutoff: 2400, resonance: 30, volume: 60, envelope: { attack: .01, decay: .3, sustain: .4, release: .4 }
  })
  const [pattern, setPattern] = useState(riff)
  const [tempo, setTempo] = useState(112)
  const [playing, setPlaying] = useState(false)
  const [step, setStep] = useState(0)
  const [held, setHeld] = useState<readonly number[]>([])
  const [trace, setTrace] = useState<Float32Array>(() => new Float32Array(512))
  const [level, setLevel] = useState(0)
  const engine = useRef<Engine>(null)
  const latest = useRef({ patch, pattern, tempo })
  const [frame, width] = useWidth(700)

  useEffect(() => {
    latest.current = { patch, pattern, tempo }
    if (engine.current) tune(engine.current, patch)
  }, [patch, pattern, tempo])
  useEffect(() => () => { engine.current?.context.close(); engine.current = null }, [])

  // Browsers allow sound only from a click or key press, so the engine starts there.
  function ready() {
    engine.current ??= start(patch)
    void engine.current.context.resume()
    return engine.current
  }
  function press(owner: string, note: number, velocity: number) {
    const audio = ready()
    if (audio.voices.has(owner)) return
    audio.voices.set(owner, noteOn(audio, patch, note, velocity))
  }
  function lift(owner: string) {
    const voice = engine.current?.voices.get(owner)
    if (!voice) return
    noteOff(engine.current!, voice)
    engine.current!.voices.delete(owner)
  }

  // Schedule a little ahead on the audio clock. Timers alone would drift and stutter.
  useEffect(() => {
    const audio = engine.current
    if (!playing || !audio) return
    let next = audio.context.currentTime + .05, index = 0
    const drawn: { at: number; step: number }[] = []
    const timer = setInterval(() => {
      const { patch, pattern, tempo } = latest.current
      const length = 60 / tempo / 4
      while (next < audio.context.currentTime + .12) {
        pattern.forEach((row, i) => { if (row[index]) noteOff(audio, noteOn(audio, patch, notes[i].note, .7, next), next + length * .8) })
        drawn.push({ at: next, step: index })
        next += length
        index = (index + 1) % 16
      }
      while (drawn.length && drawn[0].at <= audio.context.currentTime) setStep(drawn.shift()!.step)
    }, 25)
    return () => clearInterval(timer)
  }, [playing])

  useTicker(true, () => {
    const analyser = engine.current?.analyser
    if (!analyser) return
    const samples = new Float32Array(1024)
    analyser.getFloatTimeDomainData(samples)
    // Begin where the wave rises through zero, so it holds still.
    const from = Math.max(0, samples.findIndex((n, i) => i < 512 && n <= 0 && samples[i + 1] > 0))
    setTrace(samples.slice(from, from + 512))
    setLevel(Math.min(100, 140 * Math.max(...samples.map(Math.abs))))
  })

  function typeKey(event: KeyboardEvent, down: boolean) {
    const note = typed[event.code]
    if (note === undefined || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return
    if (down) { press(event.code, note, .8); setHeld([...held, note]) }
    else { lift(event.code); setHeld(held.filter(other => other !== note)) }
  }
  function releaseTyped() {
    Object.keys(typed).forEach(lift)
    setHeld([])
  }

  const edit = (change: Partial<Patch>) => setPatch({ ...patch, ...change })
  const inner = Math.max(200, width - 18)

  return (
    <section ref={frame} className="tpl" aria-label="Polyphonic synth" onKeyDown={event => typeKey(event, true)} onKeyUp={event => typeKey(event, false)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) releaseTyped() }}>
      <header className="tpl-bar">
        <div className="tpl-row"><Value value="POLY-4" /><Label text="PLAY A KEY OR START THE SEQUENCE" tone="muted" /></div>
        <Meter aria-label="Output" value={level} fill="segmented" length={Math.min(180, inner)} om={{ scale: false, threshold: 90 }} />
      </header>
      <div className="tpl-grid synth-grid">
        <Panel className="tpl-panel" title="TONE">
          <Selector label="Wave" options={waves} value={patch.wave} onValueChange={wave => edit({ wave })} />
          <div className="tpl-row">
            <Encoder label="CUTOFF" min={80} max={12000} curve="log" value={patch.cutoff} defaultValue={2400} onValueChange={cutoff => edit({ cutoff })} om={{ label: true, value: true }} />
            <Encoder label="RESONANCE" value={patch.resonance} defaultValue={30} onValueChange={resonance => edit({ resonance })} om={{ label: true, value: true }} />
            <Encoder label="VOLUME" value={patch.volume} defaultValue={60} onValueChange={volume => edit({ volume })} om={{ label: true, value: true }} />
          </div>
        </Panel>
        <Panel className="tpl-panel" title="AMP ENVELOPE">
          <Envelope label="Amp" value={patch.envelope} onValueChange={envelope => edit({ envelope })} width={Math.min(280, inner)} height={90} om={{ values: true }} />
        </Panel>
        <Panel className="tpl-panel synth-wide" title="OUTPUT">
          <Waveform samples={trace} width={inner} height={61} bar={0} />
        </Panel>
        <Panel className="tpl-panel synth-wide" title="SEQUENCE">
          <div className="tpl-row">
            <Transport label="Sequence" playback={playing ? 'playing' : 'stopped'} position={step} duration={16}
              onCommand={command => {
                if (command === 'play') { ready(); setPlaying(true) }
                else if (command === 'pause' || command === 'stop') { setPlaying(false); setStep(0) }
                else setStep((step + (command === 'back' ? 15 : 1)) % 16)
              }} />
            <Stepper label="BPM" value={tempo} min={60} max={180} step={4} onValueChange={setTempo} />
            <Button action="CLEAR" onClick={() => setPattern(silent)} />
          </div>
          <StepGrid label="Sequence" value={pattern} onValueChange={setPattern} step={playing ? step : undefined}
            tracks={notes.map(({ id, label }, i) => ({ id, label, tone: tones[i] }))} cell={Math.max(12, Math.min(26, Math.floor((inner - 40) / 16)))} />
        </Panel>
        <Panel className="tpl-panel synth-wide" title="KEYS / A TO K">
          <Piano label="Keys" from={48} to={inner > 420 ? 84 : 72} cell={Math.max(12, Math.floor(inner / (inner > 420 ? 22 : 15)))} height={96} active={held}
            onNoteOn={(note, { velocity }) => press('piano ' + note, note, velocity)} onNoteOff={note => lift('piano ' + note)} om={{ names: 'octaves' }} />
        </Panel>
      </div>
    </section>
  )
}
