import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import 'totemui-react/theme.css'
import {
  Dropdown, Encoder, Fader, Grid, Log, Meter, Scope, Selector, Spectrum, StepGrid, Stepper, Switch, Table, TextInput,
  WheelSelector, XYPad, useBindings, type LogEntry, type StepPattern
} from 'totemui-react'

const tracks = [{ id: 'k', label: 'KCK', name: 'KICK' }, { id: 's', label: 'SNR', name: 'SNARE' }]
const blank: StepPattern = [Array(8).fill(false), Array(8).fill(false)]
const compass = ['N', 'E', 'S', 'W', 'UP'].map(id => ({ id, label: id }))
const rates = ['44', '48', '96'].map(id => ({ id, label: id + 'K' }))

function Fixtures() {
  const [log, setLog] = useState<string[]>([])
  const note = (entry: string) => setLog(list => [...list, entry])
  const [entries, setEntries] = useState<LogEntry[]>(() => Array.from({ length: 12 }, (_, i) => ({ id: i, time: i, text: 'LINE ' + i })))
  const [row, setRow] = useState('a')
  const [blip, setBlip] = useState('a')
  const [locked, setLocked] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  useBindings({ K: () => note('K'), 'Shift+K': () => note('Shift+K'), 'Ctrl+S': () => note('Ctrl+S'), Space: () => note('Space'), Digit7: () => note('7') })
  useBindings({ J: () => note('J') }, field)

  return <>
    <output id="log">{log.join()}</output>
    <button id="clear" onClick={() => setLog([])}>clear</button>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 16 }}>
      <Fader label="LEVEL" value={40} defaultValue={20} wheel onCommit={(v, e) => note(`level ${v} ${e.source}`)} />
      <Fader label="HZ" value={200} min={20} max={20000} curve="log" om={{ scale: true }} />
      <Fader label="LONG" value={50} length={301} om={{ scale: true, meter: { value: 50 }, history: { samples: [1, 50] } }} />
      <Fader label="TALL" value={50} length={90} orientation="vertical" />
      <Encoder label="CUT" value={40} defaultValue={64} wheel onCommit={(v, e) => note(`cut ${v} ${e.source}`)} />
      <XYPad label="PAD" value={{ x: 0, y: 0 }} defaultValue={{ x: 10, y: -10 }} size={200} onCommit={(p, e) => note(`pad ${p.x}/${p.y} ${e.source}`)} />
      <Scope size={256} sweep="off" selected={blip} onSelectedChange={setBlip} om={{ tags: true }}
        blips={[{ id: 'a', point: { x: 0, y: 0 }, kind: 'dot' }, { id: 'b', label: 'Bravo', point: { x: 32, y: 32 }, kind: 'plus' }]}
        overlay={({ size, project }) => <i id="mark" data-size={size} data-at={JSON.stringify(project({ x: 32, y: 32 }))} />} />
      <Grid size={64} /><Meter value={50} length={61} aria-label="short" />
      <Spectrum aria-label="spectrum" samples={[0, 10, 90, 10, 0]} range={[100, 500]} band={[250, 350]} cursor={300}
        om={{ axis: true, waterfall: [[0, 0, 90, 0, 0], [0, 0, 0, 50, 0]] }} />
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 16 }}>
      <StepGrid label="Steps" tracks={tracks} value={blank} cell={20} step={2} disabled={locked}
        onCommit={(v, e) => note(`steps ${v.map(r => r.map(Number).join('')).join('/')} ${e.source}`)} />
      <button id="lock" onClick={() => setLocked(!locked)}>lock</button>
      <Log label="Lines" entries={entries} lines={4} />
      <button id="more" onClick={() => setEntries(list => [...list, { id: list.length, text: 'LINE ' + list.length, level: 'error' }])}>more</button>
      <Table label="Tracks" selected={row} onSelectedChange={setRow} columns={[{ id: 'n', label: 'NAME' }, { id: 'v', label: 'V', align: 'end' }]}
        rows={['a', 'b', 'c'].map((id, i) => ({ id, cells: { n: id.toUpperCase(), v: i } }))} />
      <div ref={field} id="field" tabIndex={-1}><TextInput label="Typing" value="" /></div>
    </div>
    <form id="form" style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 16 }}>
      <Fader label="Gain" name="gain" value={30} defaultValue={5} />
      <Switch label="Armed" name="armed" checked={false} />
      <Encoder label="Mix" name="mix" value={12} />
      <Selector label="Route" name="route" value="a" options={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]} />
      <Stepper label="Voices" name="voices" value={3} min={1} max={8} />
      <WheelSelector label="Heading" name="heading" items={compass} value="E" />
      <Dropdown label="Rate" name="rate" options={rates} value="48" om={{ label: true }} />
    </form>
  </>
}

createRoot(document.querySelector('main')!).render(<StrictMode><Fixtures /></StrictMode>)
