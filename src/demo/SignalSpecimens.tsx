import { useState } from 'react'
import {
  Button, CommandMenu, Delta, Dropdown, Encoder, Envelope, Fader, Label, OptionRow, Piano, RangeSelector, Scrubber, Selector, Stepper,
  StepGrid, Switch, Tabs, TextInput, Transport, Tree, TriggerPad, WheelSelector, XYPad,
  type Command, type EnvelopeShape, type SelectorOption, type StepPattern, type StepTrack, type TransportCommand, type TransportReading, type TreeNode
} from 'totemui-react'
import Choices from './Choices.js'
import { useMediaQuery } from './landing/consoles/motion.js'
import SignalChrome from './SignalChrome.js'
import { directions } from './instrument/data.js'
import type { SharedCatalog } from './shared.js'
import './SignalSpecimens.css'

const sources: SelectorOption[] = [
  { id: 'A', code: 'A', label: 'PAD' },
  { id: 'B', code: 'B', label: 'MIC' },
  { id: 'C', code: 'C', label: 'AUX' }
]
const drums: StepTrack[] = [
  { id: 'kick', label: 'KCK', name: 'KICK', tone: 'red' }, { id: 'snare', label: 'SNR', name: 'SNARE', tone: 'pink' },
  { id: 'hat', label: 'HAT', tone: 'blue' }
]
const beat: StepPattern = ['1000100010001010', '0000100000001000', '1010101110101011'].map(row => [...row].map(c => c === '1'))
const rates = ['44.1 KHZ', '48 KHZ', '88.2 KHZ', '96 KHZ'].map(label => ({ id: label, label }))
const banks = [{ id: 'levels', label: 'LEVELS' }, { id: 'events', label: 'EVENTS', count: 3 }, { id: 'notes', label: 'NOTES' }]
const bankText: Record<string, string> = { levels: 'PEAK -6 DB', events: '3 CLIPS SINCE 13:04', notes: 'TRIM THE LOW END' }
const files: TreeNode[] = [
  { id: 'drums', label: 'DRUMS', note: 3, children: [{ id: 'kick', label: 'KICK' }, { id: 'snare', label: 'SNARE' }, { id: 'hat', label: 'HAT', tone: 'pink', note: 'NEW' }] },
  { id: 'synths', label: 'SYNTHS', note: 1, children: [{ id: 'lead', label: 'LEAD' }] },
  { id: 'master', label: 'MASTER' }
]
const commands: Command[] = [
  { id: 'play', label: 'PLAY', group: 'TRANSPORT', keys: ['SPACE'], face: 'green' }, { id: 'loop', label: 'TOGGLE LOOP', group: 'TRANSPORT', keys: ['L'] },
  { id: 'mute', label: 'MUTE TRACK', group: 'TRACK', keys: ['M'], face: 'red' }, { id: 'copy', label: 'DUPLICATE TRACK', group: 'TRACK', keywords: 'copy', keys: ['⌘', 'D'] }
]
const openFiles = ['drums']
const seedShape: EnvelopeShape = { attack: .08, decay: .35, sustain: .6, release: .7 }
const faderDetails = ['Label', 'Value', 'Scale', 'Meter', 'Peak', 'History', 'Binding', 'Custom'] as const
type Detail = typeof faderDetails[number]
const presets = {
  Minimal: [] as Detail[],
  Standard: ['Label', 'Value', 'Scale', 'History'] as Detail[],
  Maximal: [...faderDetails] as Detail[]
}

const previewTrail = () => <span className="demo-SignalSpecimens" data-catalog-trail="">TRAIL</span>

export default function SignalSpecimens({ family, shared }: { family: string; shared: SharedCatalog }) {
  const [disabled, setDisabled] = useState(false)
  const [om, setOm] = useState<Record<string, boolean>>({})
  const [fires, setFires] = useState(0)
  const [orientation, setOrientation] = useState('Horizontal')
  const [details, setDetails] = useState(presets.Maximal)
  const [mix, setMix] = useState(0.72)
  const [choice, setChoice] = useState('A')
  const [selected, setSelected] = useState(true)
  const [confidenceZero, setConfidenceZero] = useState(false)
  const narrow = useMediaQuery('(max-width: 479px)')
  const [pattern, setPattern] = useState(beat)
  const [rate, setRate] = useState('48 KHZ')
  const [bank, setBank] = useState('levels')
  const [file, setFile] = useState('kick')
  const [ran, setRan] = useState('NONE')
  const [note, setNote] = useState('--')
  const [shape, setShape] = useState(seedShape)
  const [padPlot, setPadPlot] = useState(false)
  const [padSolid, setPadSolid] = useState(false)
  const [padTrail, setPadTrail] = useState(false)

  const density = Object.entries(presets).find(([, keys]) =>
    keys.length === details.length && keys.every(key => details.includes(key)))?.[0] ?? ''
  const faderOm = {
    label: details.includes('Label'),
    value: details.includes('Value') && { om: { unit: '%' } },
    scale: details.includes('Scale'),
    history: details.includes('History') && { samples: shared.samples },
    binding: details.includes('Binding') && {
      input: 'key' as const, keys: orientation === 'Horizontal' ? ['←', '→'] : ['↓', '↑'], face: 'blue' as const
    },
    meter: details.includes('Meter') && { value: shared.output, om: { threshold: 85, peak: 90 } },
    peak: details.includes('Peak') && 90
  }
  const axis = orientation === 'Vertical' ? 'vertical' : 'horizontal'
  const padPath = padSolid ? 'solid' : 'fading'
  const positionChoice = shared.active ? 'On' : 'Off'
  const playbackChoice = shared.playback[0].toUpperCase() + shared.playback.slice(1)

  function applyPreset(id: string) {
    setDetails(presets[id as keyof typeof presets])
  }
  function setDetail(key: Detail, show: boolean) {
    setDetails(details => show ? [...details, key] : details.filter(part => part !== key))
  }
  function command(action: TransportCommand) {
    if (action === 'forward') shared.setPlayhead(playhead => Math.min(60, playhead + 1))
    else if (action === 'back') shared.setPlayhead(playhead => Math.max(0, playhead - 1))
    else if (action === 'play') shared.setPlayback('playing')
    else if (action === 'pause') shared.setPlayback('paused')
    else if (action === 'stop') { shared.setPlayback('stopped'); shared.setPlayhead(0) }
  }
  function hit() {
    shared.setHits(hits => hits + 1)
    shared.setUsed(used => Math.min(1000, used + 1))
  }

  return (
    <div className="demo-SignalSpecimens entry" data-catalog-signal={family}>
      {family === 'Button' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Binding', 'Id', 'Activity', 'Target', 'Count', 'Last']} om={om} onOmChange={setOm} idPrefix="btn" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Button action="TRIGGER" disabled={disabled} onClick={() => setFires(fires => fires + 1)}
            om={{
              binding: om.Binding && { input: 'key', keys: ['K'], face: 'green' },
              id: om.Id && '01',
              activity: om.Activity && { state: 'held' },
              target: om.Target && 'KICK',
              count: om.Count && fires,
              lastTrigger: om.Last && { format: 'elapsed', value: 0 }
            }} />
        </div>
        <p className="demo-SignalSpecimens status">FIRES {fires}</p>
      </>}
      {family === 'Switch' && <>
        <div className="demo-SignalSpecimens" data-catalog-axis="Position">
          <Selector label="Position" options={[{ id: 'On', label: 'On' }, { id: 'Off', label: 'Off' }]}
            value={positionChoice} onValueChange={next => shared.setActive(next === 'On')} />
        </div>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Label', 'Binding', 'State', 'Activity', 'Effect', 'Last']} om={om} onOmChange={setOm} idPrefix="switch" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Switch label="MONITOR" checked={shared.active} onCheckedChange={shared.setActive} disabled={disabled}
            om={{
              label: om.Label,
              binding: om.Binding && { input: 'key', keys: ['K'], face: 'green' },
              state: om.State,
              activity: om.Activity && { state: shared.active ? 'live' : 'offline' },
              effect: om.Effect && 'CHANNEL',
              lastChange: om.Last && { format: 'elapsed', value: 0 }
            }} />
        </div>
      </>}
      {family === 'Fader' && <>
        <div className="demo-SignalSpecimens row">
          <Choices axis="Orientation" values={['Horizontal', 'Vertical']} value={orientation} onValueChange={setOrientation} />
          <div className="demo-SignalSpecimens" data-catalog-axis="Density">
            <Selector label="Density" options={['Minimal', 'Standard', 'Maximal'].map(id => ({ id, label: id }))}
              value={density} onValueChange={applyPreset} />
          </div>
        </div>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} idPrefix="fader" />
        <div className="demo-SignalSpecimens options">
          {faderDetails.map(key =>
            <OptionRow key={key} name={key.toUpperCase()} selected={details.includes(key)}
              onSelectedChange={show => setDetail(key, show)} />)}
        </div>
        <div className="demo-SignalSpecimens specimen instrument" data-catalog-live="">
          <Fader label="GAIN" value={shared.gain} onValueChange={shared.setGain} orientation={axis} disabled={disabled} om={faderOm}
            below={r => details.includes('Custom') &&
              <div className="demo-SignalSpecimens difference">
                <Label text="OUT" tone="green" />
                <Delta baseline={shared.output} current={r.value} om={{ current: true }} />
                <Label text="PP" tone="muted" />
              </div>} />
        </div>
        <div className="demo-SignalSpecimens output">
          <Fader label="OUTPUT" value={shared.output} onValueChange={shared.setOutput} om={{ label: true, value: { om: { unit: '%' } } }} />
        </div>
      </>}
      {family === 'Encoder' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Label', 'Value', 'Secondary', 'Limits', 'Step', 'Delta', 'Binding']} om={om} onOmChange={setOm} idPrefix="enc" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Encoder label="MIX" value={mix} onValueChange={setMix} max={1} step={0.01} disabled={disabled}
            om={{
              label: om.Label, value: om.Value, secondaryValue: om.Secondary && 0, limits: om.Limits, step: om.Step,
              delta: om.Delta && { baseline: 0 }, binding: om.Binding && { input: 'key', keys: ['K'], face: 'green' }
            }} />
        </div>
      </>}
      {family === 'XYPad' && <>
        <div className="demo-SignalSpecimens row">
          <Switch id="PAD-GRID" label="GRID" checked={padPlot} onCheckedChange={setPadPlot} />
          <Switch id="PAD-SOLID" label="SOLID" checked={padSolid} onCheckedChange={setPadSolid} />
        </div>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Axis', 'Grid', 'Coordinates', 'Trail', 'Binding']} om={om} onOmChange={setOm} idPrefix="pad" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <XYPad label="Position" value={shared.point} onValueChange={shared.move} xLabel="X PAN" yLabel="Y TILT" disabled={disabled}
            om={{
              axisLabels: om.Axis || padPlot,
              grid: padPlot || om.Grid,
              coordinates: om.Coordinates,
              trail: (padTrail || om.Trail) && { points: shared.points, path: padPath },
              binding: om.Binding && { input: 'midi', keys: ['CC 07'] }
            }} />
          <OptionRow name="MOVEMENT TRAIL" selected={padTrail} onSelectedChange={setPadTrail} om={{ preview: previewTrail }} />
        </div>
      </>}
      {family === 'TextInput' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Label', 'Shortcut', 'Count', 'Mode', 'Budget', 'Target', 'Last']} om={om} onOmChange={setOm} idPrefix="input" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <TextInput label="Message" value={shared.instruction} onValueChange={shared.setInstruction} disabled={disabled} placeholder="Enter a message"
            om={{
              label: om.Label,
              shortcut: om.Shortcut && { input: 'key', keys: ['ENTER'], face: 'blue' },
              tokenCount: om.Count && { current: shared.instruction.length, total: 100 },
              mode: om.Mode && 'DRAFT',
              budget: om.Budget && { value: shared.instruction.length },
              target: om.Target && 'TOTEMUI',
              lastSubmission: om.Last && { format: 'elapsed', value: 0 }
            }} />
        </div>
      </>}
      {family === 'Selector' && <>
        <div className="demo-SignalSpecimens" data-catalog-axis="Choice">
          <Selector label="Choice" options={[{ id: 'A', label: 'A' }, { id: 'B', label: 'B' }, { id: 'C', label: 'C' }]} value={choice} onValueChange={setChoice} />
        </div>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Label', 'Bindings', 'Mode', 'Description', 'Preview', 'Previous', 'Trend']} om={om} onOmChange={setOm} idPrefix="sel" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Selector label="SOURCE" options={sources} value={choice} onValueChange={setChoice} disabled={disabled}
            om={{
              label: om.Label,
              bindings: om.Bindings && [{ input: 'key', keys: ['J'], face: 'blue' }],
              mode: om.Mode && 'PAD',
              description: om.Description,
              preview: om.Preview && { value: choice },
              previous: om.Previous && 'A',
              trend: om.Trend && { samples: shared.samples }
            }} />
        </div>
      </>}
      {family === 'TriggerPad' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Binding', 'Pressure', 'Hold', 'Repeat']} om={om} onOmChange={setOm} idPrefix="trig" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <TriggerPad action="HIT" shortcut="K" disabled={disabled} onHit={hit}
            om={{
              binding: om.Binding && { input: 'key', keys: ['K'], face: 'green' },
              pressure: om.Pressure && 0.7,
              hold: om.Hold && 0.4,
              repeat: om.Repeat && 4
            }} />
        </div>
        <p className="demo-SignalSpecimens status">HITS {shared.hits}</p>
      </>}
      {family === 'Stepper' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Label', 'Limits', 'Default', 'Delta', 'Binding']} om={om} onOmChange={setOm} idPrefix="step" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Stepper label="STEP" value={shared.step} onValueChange={shared.setStep} defaultValue={8} format={value => String(value).padStart(2, '0')} disabled={disabled}
            om={{
              label: om.Label, limits: om.Limits, default: om.Default, delta: om.Delta && { baseline: 8 },
              binding: om.Binding && { input: 'key', keys: ['K'], face: 'green' }
            }} />
        </div>
      </>}
      {family === 'OptionRow' && <>
        <div className="demo-SignalSpecimens" data-catalog-axis="Selection">
          <Selector label="Selection" options={[{ id: 'Selected', label: 'Selected' }, { id: 'Unselected', label: 'Unselected' }]}
            value={selected ? 'Selected' : 'Unselected'} onValueChange={next => setSelected(next === 'Selected')} />
        </div>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Binding', 'Metadata', 'Confidence', 'Preview']} om={om} onOmChange={setOm} idPrefix="opt" />
        {om.Confidence &&
          <Switch id="OPT-CONFZERO" label="CONFIDENCE 0" checked={confidenceZero} onCheckedChange={setConfidenceZero} />}
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <OptionRow name="KICK 03" selected={selected} onSelectedChange={setSelected} disabled={disabled}
            om={{
              binding: om.Binding && { input: 'key', keys: ['K'], face: 'green' },
              metadata: om.Metadata && { label: 'LANE', value: '08' },
              confidence: om.Confidence ? (confidenceZero ? 0 : 82) : undefined,
              preview: om.Preview && { samples: shared.samples }
            }}
            trailing={() => <Label text="ROW" tone="muted" />} />
        </div>
        <p className="demo-SignalSpecimens status" data-catalog-opt-state="">{selected ? 'SELECTED' : 'UNSELECTED'}</p>
      </>}
      {family === 'Scrubber' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Label', 'Timecode', 'Markers', 'Buffer', 'Scale', 'Binding']} om={om} onOmChange={setOm} idPrefix="scrub" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Scrubber label="SEEK" value={shared.playhead} onValueChange={shared.setPlayhead} duration={60} disabled={disabled}
            om={{
              label: om.Label, timecode: om.Timecode,
              markers: om.Markers && [{ time: 12, shape: 'square' }, { time: 36, shape: 'dot' }],
              bufferedRange: om.Buffer && [0, 48], scale: om.Scale,
              binding: om.Binding && { input: 'key', keys: ['←', '→'], face: 'blue' }
            }} />
        </div>
      </>}
      {family === 'RangeSelector' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Label', 'Endpoints', 'Span', 'Scale', 'Distribution', 'Binding']} om={om} onOmChange={setOm} idPrefix="range" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <RangeSelector label="LOOP" value={shared.loop} onValueChange={shared.setLoop} max={60} minSpan={1} disabled={disabled}
            om={{
              label: om.Label, endpoints: om.Endpoints, span: om.Span, scale: om.Scale,
              distribution: om.Distribution && { samples: shared.samples },
              binding: om.Binding && { input: 'key', keys: ['←', '→'], face: 'blue' }
            }} />
        </div>
      </>}
      {family === 'Transport' && <>
        <div className="demo-SignalSpecimens" data-catalog-axis="Playback">
          <Selector label="Playback" options={['Paused', 'Playing', 'Stopped'].map(id => ({ id, label: id }))}
            value={playbackChoice} onValueChange={next => shared.setPlayback(next.toLowerCase() as TransportReading['playback'])} />
        </div>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Status', 'Clock', 'Speed', 'Progress', 'Binding']} om={om} onOmChange={setOm} idPrefix="trans" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Transport label="Playback" playback={shared.playback} position={shared.playhead} duration={60} disabled={disabled} onCommand={command}
            om={{
              status: om.Status, clock: om.Clock, speed: om.Speed && 1, progress: om.Progress,
              binding: om.Binding && { input: 'key', keys: ['SPACE'], face: 'green' }
            }} />
        </div>
      </>}
      {family === 'StepGrid' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Labels', 'Lamps', 'Playhead']} om={om} onOmChange={setOm} idPrefix="steps" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <StepGrid label="Pattern" tracks={drums} value={pattern} onValueChange={setPattern} disabled={disabled} cell={narrow ? 14 : 18}
            step={Math.floor(shared.playhead) % 16} om={{ labels: om.Labels !== false, lamps: om.Lamps !== false, playhead: om.Playhead }} />
        </div>
      </>}
      {family === 'WheelSelector' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Slots', 'Needle', 'Caption']} om={om} onOmChange={setOm} idPrefix="wsel" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <WheelSelector label="Direction" items={directions} value={shared.wheelSelection} onValueChange={shared.setWheelSelection}
            disabled={disabled} om={{ slots: om.Slots !== false, needle: om.Needle !== false, caption: om.Caption }} />
        </div>
      </>}
      {family === 'Dropdown' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Label']} om={om} onOmChange={setOm} idPrefix="drop" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Dropdown label="RATE" options={rates} value={rate} onValueChange={setRate} disabled={disabled} om={{ label: om.Label }} />
        </div>
      </>}
      {family === 'Tabs' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} idPrefix="tabs" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Tabs label="Channel" tabs={banks} value={bank} onValueChange={setBank} disabled={disabled}><Label text={bankText[bank]} /></Tabs>
        </div>
      </>}
      {family === 'Tree' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Guides', 'Notes']} om={om} onOmChange={setOm} idPrefix="tree" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Tree label="Tracks" nodes={files} selected={file} onSelectedChange={setFile} expanded={openFiles} disabled={disabled}
            om={{ guides: om.Guides !== false, notes: om.Notes !== false }} />
        </div>
      </>}
      {family === 'CommandMenu' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} idPrefix="cmd" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <CommandMenu label="Commands" commands={commands} onSelect={id => setRan(id.toUpperCase())} disabled={disabled} />
        </div>
        <p className="demo-SignalSpecimens status">RAN {ran}</p>
      </>}
      {family === 'Piano' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Names']} om={om} onOmChange={setOm} idPrefix="piano" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Piano label="Keys" disabled={disabled} cell={narrow ? 16 : 20} onNoteOn={(n, edit) => setNote(`${n} / ${edit.velocity}`)} om={{ names: om.Names || 'octaves' }} />
        </div>
        <p className="demo-SignalSpecimens status">NOTE {note}</p>
      </>}
      {family === 'Envelope' && <>
        <SignalChrome disabled={disabled} onDisabledChange={setDisabled} omKeys={['Values', 'Fill']} om={om} onOmChange={setOm} idPrefix="env" />
        <div className="demo-SignalSpecimens specimen" data-catalog-live="">
          <Envelope label="Amp" value={shape} onValueChange={setShape} disabled={disabled} om={{ values: om.Values, fill: om.Fill !== false }} />
        </div>
      </>}
    </div>
  )
}
