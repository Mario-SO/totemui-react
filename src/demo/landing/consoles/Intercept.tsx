import {
  Chip, Counter, DataTag, Delta, Encoder, EventLanes, Fader, FrequencyTag, Header, Label, Live, Log,
  Meter, Panel, RangeSelector, Scope, Selector, Sparkline, Spectrum, StateLamp, Status, Switch, TextInput,
  Time, TriggerPad, useClockFps, type BlipKind, type FaceKeysReading, type Interval, type LaneEvent,
  type LogEntry, type ScopeBlip, type Track
} from 'totemui-react'
import { clock } from '../../motion.js'
import { noise, useConsoleKeys, useConsoleMotion, useConsoleState, useMediaQuery } from './motion.js'
import './Intercept.css'

type Mode = 'AM' | 'FM' | 'SSB' | 'PSK' | 'CW'
type Emitter = {
  id: string; f: number; mode: Mode; width: number; power: number
  period: number; on: number; phase: number; bearing: number; range: number; until?: number
}
type Lane = 'BST' | 'PKT' | 'SYN' | 'ERR'

const modes = (['AM', 'FM', 'SSB', 'PSK', 'CW'] as const).map(id => ({ id, label: id }))
const kinds: Record<Mode, BlipKind> = { AM: 'dot', FM: 'diamond', SSB: 'cross', PSK: 'plus', CW: 'tick' }
const bins = 64
const binMHz = .02
const span = 20
const fallRows = 20
const pads = ['CAPTURE', 'DECODE', 'INJECT', 'REPLAY'] as const
const keys: FaceKeysReading['keys'] = [
  { key: 'Q', action: 'CAPT', face: 'red' }, { key: 'W', action: 'DEC', face: 'green' },
  { key: 'E', action: 'INJ', face: 'pink' }, { key: 'R', action: 'RPL', face: 'blue' }
]
const memories = ['433.92', '434.15', '435.05']
const fixed: Emitter[] = [
  { id: 'A1', f: 433.92, mode: 'FM', width: 1.8, power: 84, period: 5, on: 3.4, phase: 0, bearing: 38, range: 44 },
  { id: 'B2', f: 434.15, mode: 'PSK', width: .9, power: 66, period: 2.2, on: 1.2, phase: .7, bearing: 122, range: 30 },
  { id: 'C3', f: 433.6, mode: 'CW', width: .5, power: 54, period: 1.3, on: .5, phase: .2, bearing: 212, range: 52 },
  { id: 'D4', f: 434.38, mode: 'AM', width: 2.4, power: 72, period: 7, on: 6, phase: 2, bearing: 300, range: 22 },
  { id: 'E5', f: 433.36, mode: 'SSB', width: 1.2, power: 58, period: 4, on: 2.6, phase: 1, bearing: 255, range: 38 },
  { id: 'F6', f: 435.05, mode: 'PSK', width: .8, power: 70, period: 3.1, on: 2.4, phase: 1.6, bearing: 160, range: 56 }
]

type State = {
  t: number
  coarse: number
  fine: number
  gain: number
  squelch: number
  intermediate: number
  radio: number
  passband: Interval
  mode: string
  agc: boolean
  notch: boolean
  gate: boolean
  lock: boolean
  capturing: boolean
  captureStart: number
  decoded: number
  baseline: number
  command: string
  reply: string
  injected: Emitter[]
  history: number[]
  lanes: Record<Lane, LaneEvent[]>
  wasOpen: boolean
  nextPacket: number
  lastCapture: LaneEvent[]
  peaks: readonly number[]
  fall: readonly (readonly number[])[]
  entries: readonly LogEntry[]
}
const blank: State = {
  t: 0,
  coarse: 49,
  fine: 50,
  gain: 68,
  squelch: 42,
  intermediate: 56,
  radio: 72,
  passband: [27, 37],
  mode: 'FM',
  agc: true,
  notch: false,
  gate: true,
  lock: false,
  capturing: true,
  captureStart: 0,
  decoded: 0,
  baseline: 48,
  command: '',
  reply: 'READY',
  injected: [],
  history: Array.from({ length: 48 }, (_, i) => Math.round(30 + 14 * noise(i))),
  lanes: { BST: [], PKT: [], SYN: [{ time: 0, shape: 'diamond', tone: 'blue' }], ERR: [] },
  wasOpen: false,
  nextPacket: 0,
  lastCapture: [],
  peaks: [],
  fall: [],
  entries: [
    { id: 0, time: 0, source: 'SYN', text: 'RX 01 UP', level: 'good' },
    { id: 1, time: 0, source: 'SYN', text: 'CAPTURE ARMED' }
  ]
}

/** Everything the receiver works out from its settings at one instant. */
function receive({ t, coarse, fine, gain, squelch, intermediate, radio, passband, agc, notch, gate, injected }: State) {
  const tuned = 430 + coarse * .08 + (fine - 50) * .002
  const frame = Math.floor(t * 15)
  const emitters = [...fixed, ...injected]
  const active = emitters.filter(e => e.until !== undefined ? t < e.until : (t + e.phase) % e.period < e.on)
  const floor = 5 + radio * .12
  let levels = Array.from({ length: bins }, (_, i) => {
    const f = tuned + (i - bins / 2) * binMHz
    let level = floor * (.6 + .8 * noise(i, frame))
    for (const e of active) {
      const d = (f - e.f) / (e.width * binMHz)
      level += e.power * (.35 + radio / 110) * Math.exp(-d * d) * (gain / 68)
    }
    return level
  })
  if (notch) {
    let strongest = -1
    levels.forEach((level, i) => {
      if ((i < passband[0] || i > passband[1]) && (strongest < 0 || level > levels[strongest])) strongest = i
    })
    levels = levels.map((level, i) => Math.abs(i - strongest) <= 2 ? Math.min(level, floor) : level)
  }
  const peak = Math.max(...levels.slice(passband[0], passband[1] + 1))
  const scale = agc && peak > 70 ? 70 / peak : 1
  const spectrum = levels.map(level => Math.min(100, level * scale))
  const center = (passband[0] + passband[1]) / 2
  const rssi = Math.min(100, Math.round(
    Math.max(...spectrum.slice(passband[0], passband[1] + 1)) * (.6 + intermediate / 125)))
  const target = active
    .map(e => ({ e, bin: (e.f - tuned) / binMHz + bins / 2 }))
    .filter(({ bin }) => bin >= passband[0] - 1 && bin <= passband[1] + 1)
    .sort((a, b) => Math.abs(a.bin - center) - Math.abs(b.bin - center))[0]?.e
  return {
    tuned, frame, emitters, active, spectrum, center, rssi, target,
    snr: Math.max(0, Math.round(rssi - floor)),
    open: !gate || rssi >= squelch
  }
}

// Open on a full waterfall, for readers who keep motion off.
const past = Array.from({ length: fallRows }, (_, i) => receive({ ...blank, t: 2 - i / 7.5 }).spectrum)
const initial: State = { ...blank, fall: past, peaks: past[0].map((_, bin) => Math.max(...past.map(row => row[bin]))) }

const outcomes: Record<Lane, LogEntry['level']> = { BST: 'info', PKT: 'good', SYN: 'warn', ERR: 'error' }

function log(state: State, lane: Lane, shape: LaneEvent['shape'], tone: LaneEvent['tone'], text: string): State {
  const { t, lanes, capturing, lastCapture, entries } = state
  const event = { time: t, shape, tone }
  return {
    ...state,
    lanes: { ...lanes, [lane]: [...lanes[lane].filter(e => e.time > t - span), event] },
    lastCapture: capturing ? [...lastCapture.slice(-11), event] : lastCapture,
    entries: [...entries.slice(-39), { id: Number(entries.at(-1)?.id ?? 0) + 1, time: t, source: lane, text, level: outcomes[lane] }]
  }
}

function advance(state: State, dt: number): State {
  const t = state.t + dt
  let next = { ...state, t, injected: state.injected.filter(e => e.until! > t) }
  const { rssi, open, target, frame, spectrum } = receive(next)
  next.peaks = spectrum.map((level, i) => Math.max(level, (state.peaks[i] ?? 0) - 24 * dt))
  if (frame % 2 === 0) next.fall = [spectrum, ...next.fall.slice(0, fallRows - 1)]
  next.history = [...next.history.slice(1), rssi]
  if (open && !next.wasOpen) next = log(next, 'BST', 'square', 'red', `OPEN ${rssi} DB`)
  next.wasOpen = open
  if (open && target && t >= next.nextPacket) {
    next.nextPacket = t + .6 + 1.2 * noise(frame)
    if (target.mode === next.mode) next = log({ ...next, decoded: (next.decoded + 1) % 1000 }, 'PKT', 'tick', 'green', `${target.id} ${target.mode} ${target.f.toFixed(3)}`)
    else next = log(next, 'ERR', 'cross', 'red', `${target.id} IS ${target.mode}`)
  }
  return next
}

function tuning(text: string) {
  const f = Number(text)
  if (!(f >= 430 && f <= 438)) return
  const coarse = Math.round((f - 430) / .08)
  return { coarse, fine: Math.max(0, Math.min(100, Math.round(50 + (f - 430 - coarse * .08) / .002))) }
}

export default function Intercept() {
  const fps = useClockFps(clock)
  const [state, edit, get] = useConsoleState(initial)
  const {
    t, coarse, fine, gain, squelch, intermediate, radio, passband, mode, agc, notch, gate, lock,
    capturing, captureStart, decoded, baseline, command, reply, history, lanes, peaks, fall, entries
  } = state
  const { tuned, emitters, active, spectrum, center, rssi, target, snr, open } = receive(state)

  const drift = target ? Math.round((tuned + (center - bins / 2) * binMHz - target.f) * 1000) : 0
  const errorRate = !target || !open ? .5 : target.mode !== mode ? .08 : Math.pow(10, -snr / 9)
  const ber = errorRate >= .1 ? errorRate.toFixed(2) : errorRate.toExponential(0).toUpperCase()
  const live = radio === 0 ? 'offline' : capturing ? 'live' : 'held'
  const peak = Math.max(...history)
  const tracks: Track[] = Object.entries(lanes).map(([id, events]) => ({ id, label: id, events }))
  const blips = emitters.map((e): ScopeBlip => {
    const a = e.bearing * Math.PI / 180
    return {
      id: e.id, kind: kinds[e.mode], tag: e === target ? e.id : undefined,
      point: { x: Math.round(Math.sin(a) * e.range), y: Math.round(Math.cos(a) * e.range) },
      tone: e === target ? 'pink' : active.includes(e) ? undefined : 'muted'
    }
  })
  const width = Math.round((passband[1] - passband[0]) * binMHz * 1000)

  const plot = useMediaQuery('(max-width: 479px)') ? 192 : 384
  const at = (bin: number) => tuned + (bin - bins / 2) * binMHz

  const observe = useConsoleMotion(true, dt => edit(advance(get(), dt)))

  function hit(i: number) {
    const now = get()
    const { rssi, target, open, tuned, center } = receive(now)
    if (i === 0) {
      const capturing = !now.capturing
      edit(log({
        ...now, capturing, baseline: rssi, ...capturing && { captureStart: now.t, lastCapture: [] }
      }, 'SYN', 'diamond', capturing ? 'blue' : 'pink', capturing ? 'CAPTURE ON' : 'CAPTURE HELD'))
    } else if (i === 1) {
      if (target && target.mode === now.mode && open) edit(log({ ...now, decoded: now.decoded + 1 }, 'PKT', 'tick', 'green', target.id + ' DECODED'))
      else edit(log(now, 'ERR', 'cross', 'red', target ? target.id + ' IS ' + target.mode : 'NO SIGNAL'))
    } else if (i === 2) {
      // Count up from the newest signal: ids must stay unique while older ones expire.
      const last = Number(now.injected.at(-1)?.id.slice(1) ?? 6)
      const emitter: Emitter = {
        id: 'X' + (last + 1), f: tuned + (center - bins / 2) * binMHz, mode: now.mode as Mode, width: 1,
        power: 92, period: 1, on: 1, phase: 0, bearing: Math.round(noise(now.t) * 360), range: 18, until: now.t + 4
      }
      edit(log({ ...now, injected: [...now.injected.slice(-2), emitter] }, 'BST', 'plus', 'pink', emitter.id + ' INJECTED'))
    } else {
      const replayed = now.lastCapture.slice(-4).reduce((state, e) =>
        log(state, e.shape === 'tick' ? 'PKT' : 'BST', e.shape, 'blue', 'REPLAY'), now)
      edit(log(replayed, 'SYN', 'square', 'blue', 'REPLAY DONE'))
    }
  }

  function run() {
    const now = get()
    const text = now.command.trim().toUpperCase()
    if (!text) return
    const bw = text.match(/^BW\s*(\d+)$/)
    let change: Partial<State> | undefined = now.lock ? undefined : tuning(text)
    if (bw) {
      const center = (now.passband[0] + now.passband[1]) / 2
      const span = Math.max(1, Math.min(30, Math.round(Number(bw[1]) / (binMHz * 1000))))
      const start = Math.max(0, Math.min(bins - span, Math.round(center - span / 2)))
      change = { passband: [start, start + span] }
    } else if (modes.some(m => m.id === text)) change = { mode: text }
    else if (text === 'LOCK' || text === 'UNLOCK') change = { lock: text === 'LOCK' }
    edit({ ...change, reply: (change ? 'OK ' : 'ERR ') + text, command: '' })
  }

  function setLock(lock: boolean) {
    const now = get()
    edit(log({ ...now, lock, baseline: receive(now).rssi }, 'SYN', 'diamond', lock ? 'pink' : 'blue', lock ? 'LOCKED' : 'UNLOCKED'))
  }

  const root = useConsoleKeys(keys, hit, observe)

  return (
    <section className="demo-Intercept console" id="console-intercept" aria-labelledby="intercept-title"
      tabIndex={-1} ref={root}>
      <div className="demo-Intercept masthead">
        <h2 className="demo-Intercept" id="intercept-title"><span className="demo-Intercept">01</span> RF SPECTRUM / SIGNAL INTERCEPT</h2>
        <Header title="SDR INTERCEPT" om={{
          keys: { keys }, status: `RX 01  /  ${tuned.toFixed(3)} MHZ  /  ${mode}`,
          readouts: { simulation: 15, motion: fps }
        }} />
      </div>

      <div className="demo-Intercept deck">
        <Panel style={{ gridArea: 'spectrum' }} title="SPECTRUM">
          <Spectrum samples={spectrum} width={plot} height={84} range={[at(0), at(bins - 1)]}
            band={[at(passband[0]), at(passband[1])]} cursor={target?.f}
            om={{ peaks, waterfall: fall, axis: { ticks: [at(0), tuned, at(bins - 1)], format: f => f.toFixed(2) } }} />
          <RangeSelector label="PASSBAND" length={plot} max={bins} minSpan={1} value={passband} onValueChange={passband => edit({ passband })}
            om={{ endpoints: true, span: true }} />
          <div className="demo-Intercept cx-row">
            <FrequencyTag frequency={tuned.toFixed(3)} state="live" />
            {target && <FrequencyTag frequency={target.f.toFixed(3)} state="selected" />}
            {memories.map(memory =>
              <button key={memory} className="demo-Intercept memory" aria-label={'Tune ' + memory} disabled={lock}
                onClick={() => edit(tuning(memory)!)}>
                <FrequencyTag frequency={memory} state="idle" />
              </button>)}
          </div>
          <Sparkline samples={history} width={plot} height={32} min={0} max={100} plot="stepped" om={{ latest: true, extrema: true }} />
          <Meter value={rssi} length={plot} fill="segmented" om={{ peak, threshold: squelch, scale: false }} aria-label="RSSI meter" />
          <div className="demo-Intercept cx-row">
            <Delta baseline={baseline} current={rssi} om={{ current: true }} />
            <Counter current={decoded % 64} total={64} />
            <Live state={live} />
            <Time format="elapsed" value={capturing ? t - captureStart : 0} om={{ label: 'CAPT' }} />
          </div>
        </Panel>

        <Panel style={{ gridArea: 'scope' }} title="BEARING">
          <div className="demo-Intercept cx-row cx-top">
            <div className="demo-Intercept scope"><Scope blips={blips} sweep="scanning" angle={(t * 72) % 360} om={{ tags: true, rangeGrid: true }} /></div>
            <div className="demo-Intercept cx-col tags">
              <DataTag title="RSSI" value={rssi} state={open ? 'selected' : 'idle'} />
              <DataTag title="SNR" value={snr + ' DB'} />
              <DataTag title="DRIFT" value={(drift > 0 ? '+' : '') + drift + ' K'} state={Math.abs(drift) > 20 ? 'selected' : 'idle'} />
              <DataTag title="BER" value={ber} state={lock ? 'pinned' : 'idle'} />
              <Chip label="TGT" value={target?.id ?? '--'} treatment={target ? 'inverse' : 'plain'} />
              <Chip label="BW" value={width + 'K'} />
            </div>
          </div>
        </Panel>

        <Panel style={{ gridArea: 'frontend' }} title="RF CHAIN">
          <div className="demo-Intercept cx-row cx-top chain">
            <div className="demo-Intercept cx-strip"><Fader label="GAIN" orientation="vertical" value={gain} onValueChange={gain => edit({ gain })} om={{ label: true, value: true }} /></div>
            <div className="demo-Intercept cx-strip"><Fader label="SQL" orientation="vertical" value={squelch} onValueChange={squelch => edit({ squelch })} om={{ label: true, value: true, peak: rssi }} /></div>
            <div className="demo-Intercept cx-strip"><Fader label="IF" orientation="vertical" value={intermediate} onValueChange={intermediate => edit({ intermediate })} om={{ label: true, value: true }} /></div>
            <div className="demo-Intercept cx-strip"><Fader label="RF" orientation="vertical" value={radio} onValueChange={radio => edit({ radio })} om={{ label: true, value: true }} /></div>
            <Meter value={rssi} orientation="vertical" fill="segmented" om={{ peak, threshold: squelch, scale: false }} aria-label="Signal strength" />
          </div>
        </Panel>

        <Panel style={{ gridArea: 'tuning' }} title="TUNE">
          <div className="demo-Intercept cx-row cx-top">
            <Encoder label="COARSE" value={coarse} onValueChange={coarse => edit({ coarse })} disabled={lock} om={{ label: true, value: { format: () => tuned.toFixed(2) } }} />
            <Encoder label="FINE" value={fine} onValueChange={fine => edit({ fine })} disabled={lock} om={{ label: true, value: true, delta: { baseline: 50 } }} />
          </div>
          <Selector label="MODE" options={modes} columns={5} value={mode} onValueChange={mode => edit({ mode })} />
          <Chip label="TGT" value={target?.mode ?? '--'} treatment={target && target.mode === mode ? 'inverse' : 'plain'} />
        </Panel>

        <Panel style={{ gridArea: 'switches' }} title="PATH">
          <div className="demo-Intercept cx-col">
            <Switch label="AGC" checked={agc} onCheckedChange={agc => edit({ agc })} om={{ label: true, state: true }} />
            <Switch label="NOTCH" checked={notch} onCheckedChange={notch => edit({ notch })} om={{ label: true, state: true }} />
            <Switch label="SQL" checked={gate} onCheckedChange={gate => edit({ gate })} om={{ label: true, state: true }} />
            <Switch label="LOCK" checked={lock} onCheckedChange={setLock} om={{ label: true, state: true }} />
          </div>
          <Status treatment="accent" items={[
            { label: 'SQL', value: open ? 'OPEN' : 'SHUT' },
            { label: 'RATE', value: '2.4M' }, { label: 'DEPTH', value: '12B' }
          ]} />
        </Panel>

        <Panel style={{ gridArea: 'pads' }} title="ACTIONS">
          <div className="demo-Intercept cx-pads">
            {pads.map((pad, i) =>
              <TriggerPad key={pad} action={pad} onHit={() => hit(i)}
                om={{ binding: { input: 'key', keys: [keys[i].key], face: keys[i].face } }} />)}
          </div>
          <div className="demo-Intercept cx-row">
            <StateLamp state={open ? 'on' : 'off'} om={{ word: true }} />
            <StateLamp state={lock ? 'selected' : capturing ? 'pending' : 'off'} om={{ word: true }} />
          </div>
        </Panel>

        <Panel style={{ gridArea: 'log' }} title="BURST">
          <EventLanes tracks={tracks} length={plot > 192 ? 384 : undefined} window={[t - span, t]} om={{ labels: true, playhead: { at: t - .1, om: { now: false } } }} />
        </Panel>

        <Panel style={{ gridArea: 'command' }} title="CMD">
          <div className="demo-Intercept cx-row">
            <TextInput label="FREQ / FILTER" placeholder="433.920  BW 200  PSK" value={command} onValueChange={command => edit({ command })} maxLength={20}
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) run() }}
              om={{ mode: lock ? 'LOCKED' : 'TUNE', target: 'RX 01' }} />
            <Label text={reply} tone={reply.startsWith('ERR') ? 'red' : 'green'} />
          </div>
          <Log label="Receiver log" entries={entries} lines={5} />
        </Panel>
      </div>
    </section>
  )
}
