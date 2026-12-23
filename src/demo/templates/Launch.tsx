import { useState } from 'react'
import {
  Alert, Button, Chart, Dialog, EventLanes, Label, Live, Log, Meter, Panel, Scope, Selector, StateLamp, Status, Switch, TimeAxis,
  Value, type LogEntry, type LogLevel, type Track
} from 'totemui-react'
import { useTicker, useWidth } from './hooks.js'

const opening = -20
const stations = ['PROPULSION', 'GUIDANCE', 'WEATHER', 'RANGE', 'RECOVERY']
const tanks = [{ id: 'LOX', tone: 'blue' }, { id: 'RP1', tone: 'pink' }] as const
const speeds = [{ id: '1', label: '1×' }, { id: '4', label: '4×' }, { id: '8', label: '8×' }]
/** What happens when, in seconds from liftoff. */
const calls: { at: number; text: string; level?: LogLevel }[] = [
  { at: -15, text: 'INTERNAL POWER' }, { at: -8, text: 'TANKS PRESSED' }, { at: -3, text: 'IGNITION', level: 'warn' }, { at: 0, text: 'LIFTOFF', level: 'good' },
  { at: 58, text: 'MAX Q', level: 'warn' }, { at: 96, text: 'ENGINE CUTOFF' }, { at: 100, text: 'STAGE SEPARATION', level: 'good' }, { at: 150, text: 'ORBIT', level: 'good' }
]
const last = calls.at(-1)!.at
const tracks: Track[] = [
  { id: 'veh', label: 'VEH', events: [-15, 0, 58].map(time => ({ time: time - opening, shape: 'diamond', tone: 'green' })) },
  { id: 'eng', label: 'ENG', events: [-8, -3, 96].map(time => ({ time: time - opening, shape: 'square', tone: 'pink' })) },
  { id: 'stg', label: 'STG', events: [100, 150].map(time => ({ time: time - opening, shape: 'cross', tone: 'blue' })) }
]
const altitude = (t: number) => t <= 0 ? 0 : Math.min(200, 200 * (t / last) ** 1.7)
const speed = (t: number) => t <= 0 ? 0 : 100 * Math.min(1, (t / last) ** 1.4)
const clockText = (t: number) => {
  const whole = Math.abs(Math.floor(t))
  return `T${t < 0 ? '-' : '+'}${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
}

/** Poll the stations, run the count, and follow the flight. */
export default function Launch() {
  const [time, setTime] = useState(opening)
  const [running, setRunning] = useState(false)
  const [rate, setRate] = useState('4')
  const [go, setGo] = useState<Record<string, boolean>>({ PROPULSION: true, GUIDANCE: true, WEATHER: false, RANGE: true, RECOVERY: true })
  const [asking, setAsking] = useState(false)
  const [aborted, setAborted] = useState(false)
  const [entries, setEntries] = useState<LogEntry[]>([{ id: 0, time: clockText(opening), source: 'LD', text: 'POLL THE STATIONS' }])
  const [frame, width] = useWidth(700)

  const waiting = stations.filter(name => !go[name])
  const flying = time >= 0 && !aborted
  const finished = time >= last

  function write(at: number, text: string, level?: LogLevel) {
    setEntries(list => [...list, { id: list.length, time: clockText(at), source: 'LD', text, level }])
  }
  useTicker(running && !finished, seconds => {
    const next = Math.min(last, time + seconds * Number(rate))
    calls.filter(call => call.at > time && call.at <= next).forEach(call => write(call.at, call.text, call.level))
    setTime(next)
    if (next >= last) setRunning(false)
  })

  function poll(name: string, value: boolean) {
    setGo({ ...go, [name]: value })
    write(time, `${name} ${value ? 'GO' : 'NO GO'}`, value ? 'good' : 'warn')
    // A station can stop the count, but nobody can stop a rocket.
    if (!value && time < 0 && running) { setRunning(false); write(time, 'HOLD', 'warn') }
  }
  function reset() {
    setTime(opening)
    setRunning(false)
    setAborted(false)
    setEntries([{ id: 0, time: clockText(opening), source: 'LD', text: 'COUNT RECYCLED' }])
  }
  function abort() {
    setAsking(false)
    setRunning(false)
    setAborted(true)
    write(time, 'ABORT', 'error')
  }

  const seen = Math.max(1, Math.floor(Math.max(0, time)))
  const history = (at: (t: number) => number) => Array.from({ length: 76 }, (_, i) => i * 2 <= seen ? at(i * 2) : NaN)
  const inner = Math.max(200, width - 18)
  const middle = width >= 760 ? width - 236 - 220 - 8 - 18 : inner
  const climb = Math.max(0, time) / last

  return (
    <section ref={frame} className="tpl" aria-label="Launch control">
      <header className="tpl-bar">
        <div className="tpl-row"><Value value="FLIGHT 07" /><Live state={running ? 'live' : aborted ? 'offline' : 'held'} /></div>
        <div className="tpl-row">
          <Selector label="Speed" options={speeds} value={rate} onValueChange={setRate} />
          {aborted || finished ? <Button action="RECYCLE" onClick={reset} />
            : <Button action={running ? 'HOLD' : 'RESUME COUNT'} disabled={waiting.length > 0 || flying && running}
                onClick={() => { setRunning(!running); write(time, running ? 'HOLD' : 'COUNT RESUMED') }} />}
          <Button action="ABORT" disabled={aborted || finished} onClick={() => setAsking(true)} />
        </div>
      </header>
      {aborted ? <Alert className="tpl-wide" style={{ marginBottom: 4 }} title="ABORTED" level="error">Recycle to start a new count.</Alert>
        : waiting.length > 0 && time < 0 && <Alert className="tpl-wide" style={{ marginBottom: 4 }} title={`WAITING ON ${waiting.join(', ')}`} level="warn"
          action={<Button action="ALL GO" onClick={() => { setGo(Object.fromEntries(stations.map(name => [name, true]))); write(time, 'ALL STATIONS GO', 'good') }} />}>
          Every station must be GO before the count can run.</Alert>}

      <div className="tpl-grid launch-grid">
        <Panel className="tpl-panel" title="GO / NO GO">
          {stations.map(name =>
            <div key={name} className="tpl-bar tpl-fill" style={{ margin: 0 }}>
              <Label text={name} tone={go[name] ? 'paper' : 'pink'} />
              <div className="tpl-row" style={{ gap: 6 }}><Switch label={name} checked={go[name]} disabled={flying} onCheckedChange={value => poll(name, value)} /><StateLamp state={go[name] ? 'on' : 'off'} om={{ word: false }} /></div>
            </div>)}
        </Panel>

        <Panel className="tpl-panel" title="FLIGHT">
          <div className="tpl-bar tpl-fill" style={{ margin: 0 }}>
            <div className="launch-clock"><Value value={clockText(time)} treatment={flying ? 'accent' : 'plain'} /></div>
            <Status items={[{ label: 'ALT KM', value: altitude(time).toFixed(1) }, { label: 'KM/S', value: (speed(time) * .078).toFixed(2) }]} />
          </div>
          <Chart label="Ascent" plot="line" width={Math.max(160, Math.min(720, middle - 44))} height={130} range={[0, last]} format={n => n.toFixed(0)}
            series={[{ id: 'alt', label: 'ALTITUDE', samples: history(t => altitude(t) / 2), tone: 'green' }, { id: 'vel', label: 'VELOCITY', samples: history(speed), tone: 'blue' }]}
            om={{ scale: { ticks: [0, 50, 100] }, axis: { ticks: [0, 75, 150] } }} />
        </Panel>

        <Panel className="tpl-panel" title="DOWNRANGE">
          <Scope size={160} sweep={flying && !finished ? 'scanning' : 'still'} angle={(time * 40 + 7200) % 360}
            blips={[
              { id: 'pad', point: { x: -44, y: -40 }, kind: 'cross', tone: 'muted', tag: 'PAD' },
              { id: 'veh', point: { x: -44 + 88 * climb, y: -40 + 76 * climb ** .6 }, kind: 'diamond', tone: aborted ? 'red' : 'green', tag: 'F07' }
            ]} om={{ tags: true }} />
          {tanks.map(({ id, tone }, i) => {
            const left = Math.max(4, 100 - Math.max(0, Math.min(1, time / 96)) * (92 + i * 4))
            return <div key={id} className="tpl-row"><Label text={id} tone={tone} /><Meter aria-label={id} value={left} length={150} om={{ scale: false }} /></div>
          })}
        </Panel>

        <Panel className="tpl-panel launch-wide" title="SEQUENCE">
          <EventLanes tracks={tracks} window={[0, last - opening]} length={Math.max(140, inner - 60)} om={{ playhead: { at: time - opening } }} />
          <TimeAxis elapsed={time - opening} span={last - opening} length={Math.max(140, inner - 60)} ticks="major" />
        </Panel>
        <Panel className="tpl-panel launch-wide" title="CALLOUTS">
          <Log className="tpl-wide" label="Callouts" entries={entries} lines={5} />
        </Panel>
      </div>

      <Dialog title="ABORT THE LAUNCH" tone="danger" open={asking} onOpenChange={setAsking}
        actions={<><Button action="CONTINUE" onClick={() => setAsking(false)} /><Button action="ABORT" onClick={abort} /></>}>
        {flying ? 'The vehicle is in the air. This ends the flight.' : 'The count will have to start again.'}
      </Dialog>
    </section>
  )
}
