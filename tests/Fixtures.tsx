import { useState } from 'react'
import { Label, Value, Meter, Marker, Scale, Fader, Button, Switch, Selector, OptionRow, StateLamp, Delta } from 'totemui-react'
import type { MarkerShape, Tone, Treatment, Orientation, FaderOM } from 'totemui-react'
import ChannelFixtures from './ChannelFixtures.js'
import TimelineFixtures from './TimelineFixtures.js'
import InstrumentFixtures from './InstrumentFixtures.js'
import PositionFixtures from './PositionFixtures.js'
import './Fixtures.css'

const tones: Tone[] = ['paper', 'muted', 'blue', 'green', 'red', 'pink']
const treatments: Treatment[] = ['inverse', 'plain', 'accent']
const shapes: MarkerShape[] = ['square','tick','dot','diamond','cross','chevron','plus','rise','outline','bar','peak','cap']
const axes: Orientation[] = ['horizontal', 'vertical']
const lamps = ['on', 'off', 'selected', 'pending'] as const
const sources = [
  { id: 'a', code: 'A', label: 'PAD' },
  { id: 'b', code: 'B', label: 'MIC' },
  { id: 'c', code: 'C', label: 'AUX' }
]
const routes = [
  { ...sources[0], description: 'FIRST' },
  { ...sources[1], disabled: true },
  { ...sources[2], description: 'LAST' }
]

// Simulate a JavaScript caller that can pass conflicting fields despite static types.
const reused = {
  value: { value: 22, om: { unit: '%' } },
  label: { text: 'WRONG', tone: 'green' },
  scale: { min: 40, orientation: 'vertical', om: { limits: true } }
} as unknown as FaderOM

// One component per row, so changing one channel leaves the other rows' elements memoized.
function Channel({ ch }: { ch: { id: number; meter: { value: number } } }) {
  return <Fader label={'GAIN ' + ch.id} value={70} om={{ meter:ch.meter, label:true }} />
}

export default function Fixtures() {
  const [gain, setGain] = useState(70)
  const [commits, setCommits] = useState(0)
  const [last, setLast] = useState(0)
  const [secondary, setSecondary] = useState(70)
  const [decimal, setDecimal] = useState(0)
  const [on, setOn] = useState(true)
  const [details, setDetails] = useState(true)
  const [level, setLevel] = useState(0)
  const [mode, setMode] = useState(0)
  const [monitor, setMonitor] = useState(false)
  const [include, setInclude] = useState(false)
  const [choice, setChoice] = useState('a')
  const [presses, setPresses] = useState(0)
  const [events, setEvents] = useState<string[]>([])
  const [bank, setBank] = useState(() => Array.from({ length: 100 }, (_, id) => ({ id, meter: { value: 50 } })))
  const record = (entry: string) => setEvents(list => [...list, entry])

  return (
    <>
      <div className="test-Fixtures grid">
        <form>
          <Fader id="main" name="gain" label="GAIN" value={gain} onValueChange={setGain}
            onCommit={v => { setCommits(n => n + 1); setLast(v) }} />{' '}
          <output id="commit">{commits}</output>{' '}
          <output id="change">{gain}</output>{' '}
          <output id="last">{last}</output>{' '}
          <button type="reset">Reset</button>
        </form>
        <Fader id="vertical" label="VERT" orientation="vertical" value={secondary} onValueChange={setSecondary} />
        <Fader id="decimal" label="FINE" min={-1} max={1} step={0.1} value={decimal} onValueChange={setDecimal} />
        <Fader id="disabled" label="OFF" value={70} disabled />
      </div>

      <div className="test-Fixtures grid" id="models">
        {tones.map(tone => <Label key={tone} text="GAIN" tone={tone} />)}
        {treatments.map(treatment => <Value key={treatment} value="0.72" treatment={treatment} />)}
        {shapes.map(shape => <Marker key={shape} shape={shape} />)}
        {axes.map(orientation => <Scale key={orientation} orientation={orientation} />)}
        {axes.flatMap(orientation => [
          <Meter key={orientation} value={70} orientation={orientation} om={{threshold:85, peak:90}} />,
          <Meter key={orientation + 'Segmented'} value={70} orientation={orientation} fill="segmented" om={{threshold:85, peak:90}} />
        ])}
        {axes.flatMap(orientation => [
          <Fader key={orientation} label="REF" value={70} orientation={orientation} />,
          <Fader key={orientation + 'Disabled'} label="REF" value={70} orientation={orientation} disabled />
        ])}
        {lamps.map(state => <StateLamp key={state} state={state} />)}
        <Delta baseline={0.58} current={0.72} />
        <Delta baseline={0.58} current={0.72} layout="stacked" />
        {[false, true].map(disabled => <Button key={String(disabled)} action="TRIGGER" disabled={disabled} />)}
        {[true, false].flatMap(selected => [false, true].flatMap(disabled => [
          <Switch key={`switch/${selected}/${disabled}`} label="MONITOR" checked={selected} disabled={disabled} />,
          <OptionRow key={`row/${selected}/${disabled}`} name="KICK 03" selected={selected} disabled={disabled} />
        ]))}
        {sources.flatMap(source => [false, true].map(disabled =>
          <Selector key={`${source.id}/${disabled}`} label="SOURCE" value={source.id} options={sources} disabled={disabled} />
        ))}
        <ChannelFixtures />
        <TimelineFixtures />
        <PositionFixtures />
        <InstrumentFixtures />
      </div>

      <div className="test-Fixtures grid">
        <button id="extras" onClick={() => setOn(!on)}>Toggle extras</button>
        <button id="details" onClick={() => setDetails(!details)}>Toggle regions</button>
        <button id="mode" onClick={() => setMode((mode + 1) % 3)}>Meter scale</button>
        <button id="out" onClick={() => setLevel((level + 25) % 125)}>Raise level</button>
        <button id="update" onClick={() => setBank(bank.map(ch =>
          ch.id === 51 ? { ...ch, meter: { value: ch.meter.value + 1 } } : ch))}>Change one</button>
        <div id="combo">
          <Fader label="GAIN" value={gain} onValueChange={setGain} om={on && {
            label: true, value: r => <span id="replacement">{r.value} UNITS</span>, scale: true, peak: 0,
            meter: {value: level, om: {peak:0, threshold:0, scale:mode === 0 ? undefined : mode === 1}}
          }}
            leading={r => details && <span>{r.min}</span>}
            trailing={r => details && <span>{r.max}</span>}
            above={r => details && <span>{r.label}</span>}
            below={r => details && <span id="difference">{r.value - level}</span>} />
        </div>
        <div id="owned"><Fader label="GAIN" value={70} om={reused} /></div>

        <div id="custom"><Meter value={level} om={false} trailing={r => <span>{r.max - r.value} FREE</span>} /></div>
        <div id="optional">
          <Label text="GAIN" om={on && {rule:true,id:'00'}} />{' '}
          <Value value={0} om={on && {prefix:'IN', unit:{text:'HZ',tone:'green'}}} />{' '}
          <Scale om={on && {divisions:true,labels:false}} />{' '}
          <Meter value={level} orientation="vertical" om={{scale:{om:{labels:true}}}} />
        </div>
      </div>
      <div className="test-Fixtures" id="compact"><Fader label="GAIN" value={70} om={{label:true,value:{om:{unit:'%'}},scale:true}} /></div>
      <div className="test-Fixtures grid" id="signals">
        <Button action="FIRE" onClick={() => setPresses(n => n + 1)}
          om={{id: '01', target: 'KICK', count: () => <output id="hits">{presses}</output>}} />
        <Switch label="LISTEN" checked={monitor} onCheckedChange={setMonitor} om={{label:true, state:true, effect:'CUE'}}
          onCommit={(v, edit) => record('listen/' + v + '/' + edit.source)} />
        <OptionRow name="SNARE" selected={include} onSelectedChange={setInclude}
          om={{metadata:{label:'KIT',value:'08'}, confidence:0}}
          onCommit={(v, edit) => record('include/' + v + '/' + edit.source)} />
        <Selector label="ROUTE" value={choice} onValueChange={setChoice} options={routes}
          om={{description:true, preview:{value:0}}}
          onCommit={(v, edit) => record('route/' + v + '/' + edit.source)}
          below={r => <output id="route">{r.selected?.label}</output>} />
        <Button action="HOST" onClick={() => { setMonitor(false); setInclude(true); setChoice('c') }} />
        <output id="edits">{events.join(',')}</output>
        <StateLamp state="pending" om={false} />
        <Delta baseline={.3} current={.1} om={{current: r => <output id="present">{r.current}</output>}} />
      </div>
      <div className="test-Fixtures" id="bank">
        {bank.map(ch => <Channel key={ch.id} ch={ch} />)}
      </div>
    </>
  )
}
