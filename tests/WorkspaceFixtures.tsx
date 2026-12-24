import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import 'totemui-react/theme.css'
import {
  Alert, Button, Chart, CommandMenu, Dialog, Envelope, Globe, Heatmap, Piano, Tabs, Tree, Waveform, type Command, type TreeNode
} from 'totemui-react'

const nodes: TreeNode[] = [
  { id: 'src', label: 'SRC', children: [{ id: 'lib', label: 'LIB', children: [{ id: 'core', label: 'CORE' }] }, { id: 'app', label: 'APP' }] },
  { id: 'docs', label: 'DOCS', children: [] }, { id: 'readme', label: 'README' }
]
const commands: Command[] = [
  { id: 'open', label: 'OPEN FILE', group: 'FILE' }, { id: 'run', label: 'RUN TESTS', group: 'RUN', keywords: 'check' },
  { id: 'off', label: 'REOPEN', group: 'FILE', disabled: true }, { id: 'pen', label: 'PEN TOOL', group: 'EDIT' }
]
const wave = Float32Array.from({ length: 1000 }, (_, i) => i === 500 ? 1 : 0)

function Fixtures() {
  const [log, setLog] = useState<string[]>([])
  const note = (entry: string) => setLog(list => [...list, entry])
  const [file, setFile] = useState<string>()
  const [tab, setTab] = useState('a')
  const [locked, setLocked] = useState(false)
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState<number>()
  const [region, setRegion] = useState<string>()
  const [blip, setBlip] = useState<string>()
  const [shown, setShown] = useState(true)

  return <>
    <output id="log">{log.join()}</output>
    <button id="clear" onClick={() => setLog([])}>clear</button>
    <button id="lock" onClick={() => setLocked(!locked)}>lock</button>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 16 }}>
      <Tabs label="Views" value={tab} onValueChange={setTab}
        tabs={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B', disabled: true }, { id: 'c', label: 'C', count: 2 }]}>PANEL {tab}</Tabs>
      <Tree label="Files" nodes={nodes} selected={file} onSelectedChange={id => { setFile(id); note('file ' + id) }} disabled={locked} />
      <CommandMenu label="Run" commands={commands} onSelect={id => note('ran ' + id)} rows={3} />
      <Piano label="Keys" from={61} to={71} active={[64]} disabled={locked}
        onNoteOn={(n, { source }) => note(`on ${n} ${source}`)} onNoteOff={n => note('off ' + n)} />
      <Envelope label="Amp" value={{ attack: .5, decay: .5, sustain: .5, release: .5 }} span={2} width={210} height={90}
        onCommit={(v, { source }) => note(`env ${v.attack}/${v.decay}/${v.sustain}/${v.release} ${source}`)} />
      <Chart label="Load" width={103} height={67} cursor={cursor} onCursorChange={setCursor}
        series={[{ id: 'x', label: 'X', samples: [0, 50, 100, 50, 0] }, { id: 'y', label: 'Y', samples: [100, 75, NaN, 25, 0] }]} />
      <Waveform samples={wave} duration={10} position={2} selection={[4, 6]} width={100} height={41} bar={0} />
      <Heatmap label="Hits" rows={[{ id: 'm', label: 'MON', values: [0, 1, 50, 100, NaN] }]} columns={['1', '2', '3', '4', '5']} />
      <Globe label="Earth" size={256} drag blips={[{ id: 'mad', lat: 40.4, lon: -3.7, tag: 'MAD', label: 'Madrid' }, { id: 'akl', lat: -36.9, lon: 174.8 }]}
        selected={blip} onSelectedChange={setBlip} region={region} onRegionChange={id => { setRegion(id); note('region ' + id) }}
        regions={['BRA', 'ESP', 'JPN', 'EGY', 'SGP']} routes={[{ from: 'mad', to: { lat: 0, lon: 0 } }]} om={{ dial: true, tags: true, coordinates: true }}
        overlay={({ project }) => <i id="spot" data-near={JSON.stringify(project({ lat: 20, lon: 0 }))} data-far={String(project({ lat: -20, lon: 180 }))} />} />
      <Globe label="Atlas" projection="flat" size={360} routes={[{ from: { lat: 35, lon: 140 }, to: { lat: 37, lon: -122 } }]} region="BRA" om={{ axis: true }} />
      <Globe label="Horizon" size={200} height={80} spin center={{ lat: 0, lon: 10 }} />
      {shown && <Alert title="LOST SYNC" level="error" onDismiss={() => setShown(false)}>Retrying</Alert>}
      <button id="ask" onClick={() => setOpen(true)}>ask</button>
      <Dialog title="ERASE" open={open} onOpenChange={next => { note('dialog ' + next); setOpen(next) }} tone="danger"
        actions={<Button action="YES" onClick={() => setOpen(false)} />}><input aria-label="Reason" /></Dialog>
    </div>
  </>
}

createRoot(document.querySelector('main')!).render(<StrictMode><Fixtures /></StrictMode>)
