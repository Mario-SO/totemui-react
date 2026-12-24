import { useState } from 'react'
import {
  Alert, Button, Chart, CommandMenu, Dialog, Dropdown, Fader, Globe, Heatmap, Label, Live, Log, Panel, StateLamp, Stepper,
  Switch, Table, Tabs, Tree, Value, useBindings, type Command, type GlobeBlip, type LogEntry, type LogLevel, type TreeNode
} from 'totemui-react'
import { useTicker, useWidth } from './hooks.js'

const groups = { EDGE: ['GATEWAY', 'CDN'], CORE: ['API', 'AUTH', 'JOBS'], DATA: ['POSTGRES', 'CACHE'] }
const services = Object.values(groups).flat()
const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const points = 60
const home: GlobeBlip = { id: 'DUB', tag: 'DUB', label: 'Dublin', lat: 53.3, lon: -6.3, tone: 'pink' }
const edges: (GlobeBlip & { region: string; latency: number })[] = [
  { id: 'SFO', tag: 'SFO', label: 'San Francisco', lat: 37.8, lon: -122.4, region: 'USA', latency: 138 },
  { id: 'GRU', tag: 'GRU', label: 'São Paulo', lat: -23.5, lon: -46.6, region: 'BRA', latency: 184 },
  { id: 'FRA', tag: 'FRA', label: 'Frankfurt', lat: 50.1, lon: 8.7, region: 'DEU', latency: 24 },
  { id: 'BOM', tag: 'BOM', label: 'Mumbai', lat: 19.1, lon: 72.9, region: 'IND', latency: 126 },
  { id: 'NRT', tag: 'NRT', label: 'Tokyo', lat: 35.8, lon: 140.4, region: 'JPN', latency: 211 }
]

type Service = { load: number[]; latency: number[]; down: number }

/** Repeatable noise, so the first render is the same everywhere. */
function noise(seed: number) {
  const n = Math.sin(seed * 127.1) * 43758.5453
  return n - Math.floor(n)
}
function sample(service: number, time: number) {
  const load = 34 + service * 5 + 16 * Math.sin(time / 9 + service) + 10 * noise(time + service * 100)
  // JOBS spikes every so often.
  const spike = services[service] === 'JOBS' && time % 90 > 66 ? 34 : 0
  return Math.min(99, load + spike)
}
function open(service: number): Service {
  const load = Array.from({ length: points }, (_, i) => sample(service, i))
  return { load, latency: load.map(n => 20 + n * 2.2), down: 0 }
}
const requests = days.map((label, d) => ({
  id: label, label,
  values: hours.map((_, h) => Math.round(Math.max(2, (d > 4 ? 45 : 88) * Math.sin((h - 5) / 6.2) + 18 * noise(d * 24 + h))))
}))

/** Watch services, read their history and act on one that misbehaves. */
export default function Monitor() {
  const [state, setState] = useState(() => services.map((_, i) => open(i)))
  const [time, setTime] = useState(points)
  const [live, setLive] = useState(true)
  const [selected, setSelected] = useState('API')
  const [view, setView] = useState('overview')
  const [region, setRegion] = useState('BRA')
  const [cursor, setCursor] = useState<number>()
  const [limit, setLimit] = useState(85)
  const [minutes, setMinutes] = useState(5)
  const [channel, setChannel] = useState('page')
  const [paging, setPaging] = useState(true)
  const [quiet, setQuiet] = useState<string>()
  const [asking, setAsking] = useState(false)
  const [palette, setPalette] = useState(false)
  const [entries, setEntries] = useState<LogEntry[]>([
    { id: 0, time: '13:02:10', source: 'DEPLOY', text: 'API 4.12.0 ROLLED OUT', level: 'good' },
    { id: 1, time: '13:03:44', source: 'CACHE', text: 'EVICTIONS ABOVE NORMAL', level: 'warn' }
  ])
  const [frame, width] = useWidth(640)

  const index = services.indexOf(selected)
  const service = state[index]
  const latest = (i: number) => state[i].load.at(-1)!
  const status = (i: number) => state[i].down > 0 ? 'down' : latest(i) > limit ? 'hot' : 'ok'
  const hot = services.find((name, i) => status(i) === 'hot' && name !== quiet)

  function write(source: string, text: string, level?: LogLevel) {
    const stamp = new Date().toISOString().slice(11, 19)
    setEntries(list => [...list.slice(-60), { id: Number(list.at(-1)!.id) + 1, time: stamp, source, text, level }])
  }

  const [pending, setPending] = useState(0)
  useTicker(live, seconds => {
    if (pending + seconds < 1) { setPending(pending + seconds); return }
    setPending(0)
    setTime(time + 1)
    setState(state.map(({ load, latency, down }, i) => {
      const next = down > 0 ? 0 : sample(i, time)
      return { load: [...load.slice(1), next], latency: [...latency.slice(1), down > 0 ? 0 : 20 + next * 2.2], down: Math.max(0, down - 1) }
    }))
    state.forEach(({ down }, i) => { if (down === 1) write(services[i], 'BACK UP', 'good') })
  })

  function restart() {
    setAsking(false)
    setState(state.map((item, i) => i === index ? { ...item, down: 5 } : item))
    write(selected, 'RESTARTING', 'warn')
  }

  const commands: Command[] = [
    { id: 'restart', label: `RESTART ${selected}`, group: 'ACTIONS', keywords: 'reboot' },
    { id: 'live', label: live ? 'PAUSE UPDATES' : 'RESUME UPDATES', group: 'ACTIONS', keys: ['P'], face: 'green' },
    ...['overview', 'map', 'hosts', 'rules'].map(id => ({ id: 'view ' + id, label: 'SHOW ' + id.toUpperCase(), group: 'VIEWS' })),
    ...services.map(name => ({ id: 'open ' + name, label: name, group: 'SERVICES' }))
  ]
  function run(id: string) {
    setPalette(false)
    if (id === 'restart') setAsking(true)
    else if (id === 'live') setLive(!live)
    else if (id.startsWith('view ')) setView(id.slice(5))
    else setSelected(id.slice(5))
  }
  useBindings({ 'Mod+K': () => setPalette(true), P: () => setLive(!live) })

  const nodes: TreeNode[] = Object.entries(groups).map(([group, names]) => ({
    id: group, label: group, children: names.map(name => {
      const i = services.indexOf(name)
      const now = status(i)
      return { id: name, label: name, tone: now === 'ok' ? undefined : 'red', note: now === 'down' ? 'DOWN' : Math.round(latest(i)) + '%' }
    })
  }))
  const [expanded, setExpanded] = useState<readonly string[]>(Object.keys(groups))
  const plot = Math.max(160, Math.min(900, width) - 60)

  return (
    <section className="tpl" aria-label="Service monitor">
      <header className="tpl-bar">
        <div className="tpl-row"><Value value="PROD / EU-WEST" /><Live state={live ? 'live' : 'held'} /></div>
        <div className="tpl-row">
          <Button action={live ? 'PAUSE' : 'RESUME'} onClick={() => setLive(!live)} />
          <Button action="COMMANDS" om={{ binding: { input: 'chord', keys: ['⌘', 'K'] } }} onClick={() => setPalette(true)} />
        </div>
      </header>

      {hot && <Alert className="tpl-wide" style={{ marginBottom: 4 }} title={`${hot} ABOVE ${limit}%`} level="error" onDismiss={() => setQuiet(hot)}
        action={<Button action="OPEN" onClick={() => { setSelected(hot); setView('overview') }} />}>Load has crossed the limit you set.</Alert>}

      <div className="tpl-grid monitor-grid">
        <Panel className="tpl-panel" title="SERVICES">
          <Tree className="tpl-wide" label="Services" nodes={nodes} selected={selected} expanded={expanded} onExpandedChange={setExpanded}
            onSelectedChange={id => { if (services.includes(id)) setSelected(id) }} />
        </Panel>

        <Panel className="tpl-panel" title={selected}>
          <div className="tpl-bar tpl-fill" style={{ margin: 0 }}>
            <div className="tpl-row">
              <StateLamp state={status(index) === 'ok' ? 'on' : status(index) === 'hot' ? 'pending' : 'off'} om={{ word: false }} />
              <Label text={{ ok: 'HEALTHY', hot: 'OVER LIMIT', down: 'RESTARTING' }[status(index)]} tone={status(index) === 'ok' ? 'green' : 'red'} />
            </div>
            <Button action="RESTART" disabled={service.down > 0} onClick={() => setAsking(true)} />
          </div>
          <Tabs className="tpl-wide" label="Service views" value={view} onValueChange={setView}
            tabs={[{ id: 'overview', label: 'OVERVIEW' }, { id: 'map', label: 'MAP' }, { id: 'hosts', label: 'HOSTS', count: 4 }, { id: 'rules', label: 'RULES' }]}>
            <div ref={frame} className="tpl-stack">
              {view === 'overview' && <>
                {/* One cursor reads both charts. */}
                <Chart label="Load" series={[{ id: 'load', label: 'LOAD %', samples: service.load }]} plot="filled" width={plot} height={90} range={[-points, 0]}
                  cursor={cursor} onCursorChange={setCursor} format={n => n.toFixed(0)} om={{ scale: { ticks: [0, 50, 100] }, threshold: limit }} />
                <Chart label="Latency" width={plot} height={90} max={300} range={[-points, 0]} cursor={cursor} onCursorChange={setCursor} format={n => n.toFixed(0)}
                  series={[
                    { id: 'p50', label: 'P50 MS', samples: service.latency.map(n => n * .5), tone: 'green' },
                    { id: 'p99', label: 'P99 MS', samples: service.latency, tone: 'pink' }
                  ]} om={{ scale: { ticks: [0, 150, 300] }, axis: { ticks: [-60, -30, 0] } }} />
                <Label text="REQUESTS BY HOUR" tone="muted" />
                <div className="tpl-scroll">
                  <Heatmap label="Requests by hour" rows={requests} columns={hours} tone="green" cell={Math.max(8, Math.min(20, Math.floor((width - 40) / 24)))}
                    om={{ columns: 4, key: true }} />
                </div>
              </>}
              {view === 'map' && <div className="tpl-row" style={{ gap: 32 }}>
                <Globe label="Edge locations" size={Math.max(160, Math.min(400, plot - 40))} height={270} drag
                  region={region} onRegionChange={setRegion} regions={edges.map(edge => edge.region)}
                  blips={[home, ...edges]} routes={edges.map(({ id }) => ({ from: 'DUB', to: id }))} om={{ dial: true, pin: false }} />
                <div className="tpl-scroll">
                  <Table label="Edges" selected={region} onSelectedChange={setRegion}
                    columns={[{ id: 'edge', label: 'EDGE' }, { id: 'city', label: 'CITY' }, { id: 'latency', label: 'MS', align: 'end' }]}
                    rows={edges.map(({ id, region, label, latency }) => ({ id: region, cells: { edge: id, city: label!.toUpperCase(), latency } }))} />
                </div>
              </div>}
              {view === 'hosts' &&
                <div className="tpl-scroll">
                  <Table label="Hosts" om={{ rules: true }}
                    columns={[{ id: 'host', label: 'HOST' }, { id: 'zone', label: 'ZONE' }, { id: 'cpu', label: 'CPU', align: 'end' }, { id: 'mem', label: 'MEM', align: 'end' }, { id: 'up', label: 'UP', align: 'end' }]}
                    rows={['A', 'A', 'B', 'C'].map((zone, i) => ({
                      id: String(i),
                      cells: {
                        host: `${selected}-0${i + 1}`, zone: 'EUW1-' + zone, cpu: Math.round(latest(index) * (.8 + i * .08)) + '%',
                        mem: 40 + Math.round(noise(index * 9 + i) * 40) + '%', up: service.down > 0 ? '0 D' : 12 + i * 7 + ' D'
                      }
                    }))} />
                </div>}
              {view === 'rules' && <>
                <Fader label="ALERT ABOVE" value={limit} onValueChange={setLimit} defaultValue={85} om={{ label: true, value: { om: { unit: '%' } }, scale: true }} />
                <Stepper label="FOR AT LEAST" value={minutes} min={1} max={30} onValueChange={setMinutes} format={n => n + ' MIN'} om={{ label: true }} />
                <Dropdown label="SEND TO" value={channel} onValueChange={setChannel} om={{ label: true }}
                  options={[{ id: 'page', label: 'ON-CALL PAGER' }, { id: 'chat', label: 'TEAM CHAT' }, { id: 'mail', label: 'EMAIL' }]} />
                <Switch label="ENABLED" checked={paging} onCheckedChange={setPaging} om={{ label: true, state: true }} />
                <Button action="SAVE RULE" onClick={() => write('RULES', `LOAD ABOVE ${limit}% FOR ${minutes} MIN ${paging ? 'ON' : 'OFF'}`, 'good')} />
              </>}
            </div>
          </Tabs>
        </Panel>

        <Panel className="tpl-panel monitor-log" title="EVENTS">
          <Log className="tpl-wide" label="Events" entries={entries} lines={5} />
        </Panel>
      </div>

      <Dialog title={`RESTART ${selected}`} tone="danger" open={asking} onOpenChange={setAsking}
        actions={<><Button action="CANCEL" onClick={() => setAsking(false)} /><Button action="RESTART" onClick={restart} /></>}>
        Requests in flight will be dropped. It takes about five seconds.
      </Dialog>
      <Dialog title="COMMANDS" open={palette} onOpenChange={setPalette}>
        <CommandMenu label="Commands" commands={commands} onSelect={run} autoFocus style={{ '--tt-command-width': '100%' } as object} />
      </Dialog>
    </section>
  )
}
