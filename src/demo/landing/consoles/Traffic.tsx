import type { CSSProperties } from 'react'
import {
  Callout, ChatOutput, Counter, DataTag, Delta, FaceKeys, Header, Label, Marker,
  Meter, OptionRow, Panel, Scale, Scope, Selector, Status, Table, TriggerPad, Value, WheelSelector,
  WheelSlot, XYPad, useClockFps, type BlipKind, type Face, type FaceKeysReading, type Point,
  type ScopePlot, type TableColumn, type WheelItem
} from 'totemui-react'
import { cx } from '../../../lib/internal/part.js'
import { clock } from '../../motion.js'
import { useConsoleKeys, useConsoleMotion, useConsoleState, useMediaQuery } from './motion.js'
import './Traffic.css'

type Target = {
  id: string; x: number; y: number; hdg: number; spd: number; alt: number; clearedAlt: number
  clearedHdg: number; squawk: string; kind: BlipKind; hold: boolean; handed: boolean; trail: Point[]
}
type Message = { text: string; highlight?: Face }

const classes = [
  { id: 'ALL', label: 'ALL' }, { id: 'diamond', label: 'HVY' }, { id: 'plus', label: 'MED' },
  { id: 'dot', label: 'LGT' }, { id: 'tick', label: 'VFR' }
]
const clearances: WheelItem[] = ['CLB', 'DES', 'LFT', 'RGT', 'HOLD', 'DCT', 'HDOF', 'SPD']
  .map(id => ({ id, label: id }))
const keys: FaceKeysReading['keys'] = [
  { key: 'A', action: 'NEXT', face: 'blue' }, { key: 'S', action: 'PREV', face: 'green' },
  { key: 'D', action: 'ISSUE', face: 'red' }, { key: 'F', action: 'HDOF', face: 'pink' }
]
const seed: [string, number, number, number, number, number, string, BlipKind][] = [
  ['TX41', -40, 30, 110, 260, 340, '4211', 'diamond'], ['KR07', 34, 44, 215, 230, 280, '3306', 'plus'],
  ['VL22', -12, -38, 20, 180, 120, '7012', 'dot'], ['MN63', 50, -20, 290, 250, 310, '5520', 'diamond'],
  ['PQ18', -54, -10, 75, 150, 60, '1200', 'tick'], ['ZB90', 6, 12, 160, 210, 240, '6644', 'plus']
]
const strips: TableColumn[] = [
  { id: 'id', label: 'TRK' }, { id: 'alt', label: 'FL', align: 'end' }, { id: 'hdg', label: 'HDG', align: 'end' },
  { id: 'spd', label: 'KT', align: 'end' }, { id: 'state', label: 'STATE' }
]
const exit: Point = { x: 64, y: 40 }

type State = {
  targets: Target[]
  selected: number
  cursor: Point
  transponder: boolean
  vector: boolean
  corridor: boolean
  alerts: boolean
  filter: string
  clear: string
  issued: number
  sample: number
  messages: Message[]
}
const initial: State = {
  targets: seed.map(([id, x, y, hdg, spd, alt, squawk, kind]) => ({
    id, x, y, hdg, spd, alt, clearedAlt: alt, clearedHdg: hdg, squawk, kind, hold: false, handed: false,
    trail: [{ x, y }]
  })),
  selected: 0,
  cursor: { x: 30, y: -12 },
  transponder: true,
  vector: false,
  corridor: true,
  alerts: true,
  filter: 'ALL',
  clear: 'CLB',
  issued: 0,
  sample: 0,
  messages: [
    { text: 'TX41 CONTACT SECTOR 12 FL340', highlight: 'blue' },
    { text: 'ZB90 MAINTAIN FL240', highlight: 'green' }
  ]
}

const bearing = (from: Point, to: Point) => (Math.atan2(to.x - from.x, to.y - from.y) * 180 / Math.PI + 360) % 360
const three = (n: number) => String(Math.round(n) % 360).padStart(3, '0')

function findConflicts(targets: Target[]) {
  const pairs: [Target, Target][] = []
  for (let i = 0; i < targets.length; i++) for (let j = i + 1; j < targets.length; j++) {
    const a = targets[i], b = targets[j]
    if (Math.hypot(a.x - b.x, a.y - b.y) < 16 && Math.abs(a.alt - b.alt) < 40) pairs.push([a, b])
  }
  return pairs
}

function fly(t: Target, dt: number, steer: Point | undefined, record: boolean): Target {
  const want = steer ? bearing(t, steer) : t.clearedHdg
  const turn = ((want - t.hdg + 540) % 360) - 180
  const hdg = t.hold ? (t.hdg + 9 * dt) % 360 : (t.hdg + Math.max(-6 * dt, Math.min(6 * dt, turn)) + 360) % 360
  const alt = t.alt + Math.max(-2 * dt, Math.min(2 * dt, t.clearedAlt - t.alt))
  const a = hdg * Math.PI / 180
  let x = t.x + Math.sin(a) * t.spd * dt / 90
  let y = t.y + Math.cos(a) * t.spd * dt / 90
  let trail = t.trail
  if (Math.abs(x) > 64 || Math.abs(y) > 64) {
    x = Math.abs(x) > 64 ? -Math.sign(x) * 63 : x
    y = Math.abs(y) > 64 ? -Math.sign(y) * 63 : y
    trail = []
  }
  if (record || !trail.length) trail = [...trail.slice(-13), { x: Math.round(x), y: Math.round(y) }]
  return { ...t, x, y, hdg, alt, clearedHdg: want, trail }
}

export default function Traffic() {
  const fps = useClockFps(clock)
  const wide = useMediaQuery('(min-width: 1200px)')
  const narrow = useMediaQuery('(max-width: 359px)')
  const [state, edit, get] = useConsoleState(initial)
  const { targets, selected, cursor, transponder, vector, corridor, alerts, filter, clear, issued, messages } = state

  const span = wide ? 384 : 256
  const current = targets[selected]
  const conflicts = findConflicts(targets)
  const inSector = targets.filter(t => !t.handed).length

  const dimmed = (t: Target) => t.handed || (filter !== 'ALL' && t.kind !== filter)
  const conflicted = (t: Target) => conflicts.some(pair => pair.includes(t))

  const observe = useConsoleMotion(true, dt => {
    const { sample, targets, vector, selected, cursor } = get()
    const record = sample + dt >= .5
    edit({
      sample: record ? 0 : sample + dt,
      targets: targets.map((t, i) => fly(t, dt, vector && i === selected ? cursor : undefined, record))
    })
  })

  function issue() {
    const { targets, selected, clear: id, issued, messages } = get()
    const t = targets[selected]
    const next = { ...t, hold: false }
    switch (id) {
      case 'CLB': next.clearedAlt = Math.min(400, t.clearedAlt + 40); break
      case 'DES': next.clearedAlt = Math.max(20, t.clearedAlt - 40); break
      case 'LFT': next.clearedHdg = (t.clearedHdg + 330) % 360; break
      case 'RGT': next.clearedHdg = (t.clearedHdg + 30) % 360; break
      case 'HOLD': next.hold = true; break
      case 'DCT': next.clearedHdg = bearing(t, exit); break
      case 'HDOF': next.handed = true; break
      case 'SPD': next.spd = Math.max(140, t.spd - 20); break
    }
    const detail = id === 'CLB' || id === 'DES' ? ' FL' + next.clearedAlt
      : id === 'LFT' || id === 'RGT' ? ' HDG ' + three(next.clearedHdg)
      : id === 'SPD' ? ' ' + next.spd + ' KT' : id === 'HDOF' ? ' SECTOR 13' : ''
    edit({
      targets: targets.map((old, i) => i === selected ? next : old),
      issued: issued + 1,
      messages: [...messages.slice(-5), { text: `${t.id} ${id}${detail}`, highlight: id === 'HDOF' ? 'pink' : 'green' }]
    })
  }

  function hotkey(i: number) {
    const { selected, targets } = get()
    if (i === 0) edit({ selected: (selected + 1) % targets.length })
    else if (i === 1) edit({ selected: (selected + targets.length - 1) % targets.length })
    else {
      if (i === 3) edit({ clear: 'HDOF' })
      issue()
    }
  }

  const root = useConsoleKeys(keys, hotkey, observe)

  function overlay({ size, project }: ScopePlot) {
    const here = project(current), aim = project(cursor)
    const corridorPoints = [[-64, -21], [-64, -11], [64, 29], [64, 19]]
      .map(([x, y]) => project({ x, y })).map(p => p.x + ',' + p.y).join(' ')
    return <>
      <svg className="demo-Traffic overlay" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
        {corridor && <polygon points={corridorPoints} className="demo-Traffic corridor" />}
        {targets.map(t => {
          const from = project(t), a = t.hdg * Math.PI / 180
          return <line key={t.id} x1={from.x} y1={from.y}
            x2={from.x + Math.sin(a) * t.spd / 12} y2={from.y - Math.cos(a) * t.spd / 12}
            className={cx('demo-Traffic vector', t === current && 'chosen', dimmed(t) && 'dim')} />
        })}
        {conflicts.map(([a, b]) => {
          const from = project(a), to = project(b)
          return <line key={a.id + b.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="demo-Traffic conflict" />
        })}
        <line x1={here.x + 4} y1={here.y + 4} x2={here.x + 18} y2={here.y + 18} className="demo-Traffic leader" />
        {vector && <line x1={here.x} y1={here.y} x2={aim.x} y2={aim.y} className="demo-Traffic lock" />}
      </svg>
      {transponder && targets.filter(t => !dimmed(t) && t !== current).map(t => {
        const at = project(t)
        return (
          <div key={t.id} className="demo-Traffic tag" 
            style={{ top: at.y - 17, ...at.x > size - 64 ? { right: size - at.x + 10 } : { left: at.x + 6 } }}>
            <DataTag title={t.id} value={'FL' + Math.round(t.alt)} state={conflicted(t) ? 'selected' : 'idle'} />
          </div>
        )
      })}
      <div className="demo-Traffic cursor" style={{ left: aim.x, top: aim.y }}><Marker shape="plus" tone="blue" /></div>
      <div className="demo-Traffic callout" style={{ left: Math.min(here.x + 18, size - 70), top: Math.min(here.y + 18, size - 40) }}>
        <Callout accent="signal" om={{ third: true }} lines={[
          current.id + ' ' + current.squawk, 'FL' + Math.round(current.alt) + ' ' + three(current.hdg),
          current.spd + 'KT ' + (current.hold ? 'HOLD' : current.handed ? 'HDOF' : 'S12')
        ]} />
      </div>
      {alerts && conflicts.slice(0, 1).map(([a, b]) => {
        const at = project(a)
        return (
          <div key={a.id + b.id} className="demo-Traffic alert"
            style={{ left: Math.max(2, Math.min(at.x - 30, size - 66)), top: Math.max(2, at.y - 40) }}>
            <Callout accent="secondary" lines={['CONFLICT', a.id + ' ' + b.id]} />
          </div>
        )
      })}
    </>
  }

  return (
    <section className="demo-Traffic console" id="console-traffic" aria-labelledby="traffic-title"
      tabIndex={-1} ref={root}>
      <div className="demo-Traffic masthead">
        <h2 className="demo-Traffic" id="traffic-title"><span className="demo-Traffic">02</span> SECTOR TRAFFIC / TELEMETRY</h2>
        <Header title="SECTOR 12" om={{
          keys: { keys }, status: `${inSector} TRK  /  ${conflicts.length} CNF  /  ${issued} CLR`,
          readouts: { simulation: 15, motion: fps }
        }} />
      </div>

      <div className="demo-Traffic deck">
        <Panel style={{ gridArea: 'radar' }} title="SECTOR 12">
          <Scope size={span} sweep="off" selected={current.id} overlay={overlay}
            onSelectedChange={id => edit({ selected: targets.findIndex(t => t.id === id) })}
            blips={targets.map(t => ({
              id: t.id, point: t, kind: t.kind,
              tone: t === current ? 'pink' : dimmed(t) ? 'muted' : conflicted(t) ? 'red' : undefined
            }))}
            om={{
              rangeGrid: {
                system: 'cartesian', trail: current.trail,
                om: { center: false, quadrants: { upperLeft: 'N W', upperRight: 'N E', lowerLeft: 'S W', lowerRight: 'S E' } }
              }
            }} />
          <div className="demo-Traffic cx-row">
            <Scale min={0} max={128} ticks={[0, 64, 128]} format={n => n + (n === 128 ? 'NM' : '')} om={{ labels: true }} />
            <Value value={String(targets.length)} om={{ prefix: 'TRK' }} />
            <Value value={String(cursor.x)} om={{ prefix: 'X' }} />
            <Value value={String(cursor.y)} om={{ prefix: 'Y' }} />
            <Label text={vector ? 'LOCK' : 'FREE'} tone={vector ? 'blue' : 'muted'} />
          </div>
        </Panel>

        <Panel style={{ gridArea: 'telemetry' }} title={`TELEMETRY / ${current.id}`}>
          <div className="demo-Traffic cx-row cx-top">
            <div className="demo-Traffic cx-col">
              <DataTag title="ALT" value={'FL' + Math.round(current.alt)} state="selected" />
              <DataTag title="HDG" value={three(current.hdg)} />
              <DataTag title="SPD" value={current.spd + ' KT'} />
              <DataTag title="SQUAWK" value={current.squawk} state={current.squawk === '1200' ? 'pinned' : 'idle'} />
              <DataTag title="SECTOR" value={current.handed ? '13' : '12'} />
              <Delta baseline={current.clearedAlt} current={Math.round(current.alt)} om={{ current: true }} />
              <Counter current={inSector} total={8} />
            </div>
            <div className="demo-Traffic cx-row cx-top altitude">
              <Scale orientation="vertical" min={0} max={400} ticks={[0, 100, 200, 300, 400]} om={{ labels: true }} />
              <Meter value={current.alt} max={400} orientation="vertical" om={{ threshold: current.clearedAlt, scale: false }} aria-label="Altitude" />
            </div>
          </div>
        </Panel>

        <Panel style={{ gridArea: 'cursor' }} title="CURSOR">
          <div className="demo-Traffic pad">
            <XYPad label="Sector cursor" value={cursor} onValueChange={cursor => edit({ cursor })} xLabel="E" yLabel="N"
              om={{ axisLabels: true, coordinates: true }} />
          </div>
          <Value value={three(bearing(current, cursor))} treatment="accent" om={{ prefix: 'BRG', unit: 'DEG' }} />
          <Status treatment="accent" items={[
            { label: 'TFC', value: inSector }, { label: 'CONF', value: conflicts.length },
            { label: 'HDOF', value: targets.length - inSector }, { label: 'CLR', value: clear }
          ]} />
        </Panel>

        <Panel style={{ gridArea: 'filters' }} title="FILTER">
          <div className="demo-Traffic cx-col">
            <OptionRow name="XPDR" selected={transponder} onSelectedChange={transponder => edit({ transponder })}
              om={{ metadata: { label: 'TAG', value: transponder ? 'ON' : 'OFF' } }} />
            <OptionRow name="VECTOR" selected={vector} onSelectedChange={vector => edit({ vector })}
              om={{ metadata: { label: 'LCK', value: vector ? current.id : '--' } }} />
            <OptionRow name="CORRIDOR" selected={corridor} onSelectedChange={corridor => edit({ corridor })}
              om={{ metadata: { label: 'J41', value: corridor ? 'ON' : 'OFF' } }} />
            <OptionRow name="ALERTS" selected={alerts} onSelectedChange={alerts => edit({ alerts })}
              om={{ confidence: Math.min(100, conflicts.length * 50) }} />
          </div>
          <Selector label="CLASS" options={classes} columns={narrow ? 3 : 5} value={filter} onValueChange={filter => edit({ filter })}
            option={(item, on) => <>
              {item.id === 'ALL' ? <Marker shape="outline" tone={on ? 'paper' : 'muted'} />
                : <Marker shape={item.id as 'diamond'} tone={on ? 'pink' : 'muted'} />}
              {' '}{item.label}
            </>} />
        </Panel>

        <Panel style={{ gridArea: 'clear' }} title="CLEAR">
          <div className="demo-Traffic cx-row cx-top">
            <WheelSelector label="Clearance" items={clearances} value={clear} onValueChange={clear => edit({ clear })} om={{ slots: !narrow }} />
            <div className="demo-Traffic cx-col issue">
              <WheelSlot label={clear} state="selected" />
              <TriggerPad action="ISSUE" onHit={issue} om={{ binding: { input: 'key', keys: ['D'], face: 'red' } }} />
              <Label text={current.id} tone="pink" />
            </div>
          </div>
        </Panel>

        <Panel style={{ gridArea: 'comms' }} title="COMMS">
          <div className="demo-Traffic cx-col">
            <ChatOutput size="compact" style={{ '--tt-chat-width': `${wide ? 420 : 280}px` } as CSSProperties} highlight="ink"
              runs={messages.slice(-4).map((m, i, all) => ({ text: m.text + (i < all.length - 1 ? '  /  ' : ''), highlight: m.highlight }))}
              om={{ header: 'S12 / 128.40', time: issued }} />
            <FaceKeys keys={keys} layout="inline" />
          </div>
        </Panel>

        <Panel style={{ gridArea: 'strips' }} title="STRIPS">
          <Table label="Flight strips" columns={strips} selected={current.id}
            onSelectedChange={id => edit({ selected: targets.findIndex(t => t.id === id) })}
            rows={targets.map(t => ({
              id: t.id, label: t.id + ' strip', tone: conflicted(t) ? 'red' : dimmed(t) ? 'muted' : undefined,
              cells: {
                id: t.id, alt: Math.round(t.alt), hdg: three(t.hdg), spd: t.spd,
                state: t.handed ? 'HDOF' : t.hold ? 'HOLD' : conflicted(t) ? 'CNF' : 'S12'
              }
            }))} />
        </Panel>
      </div>
    </section>
  )
}
