import { useState, type CSSProperties } from 'react'
import {
  Alert, Binding, Blip, Button, Callout, Chart, ChatOutput, Chip, Controls, Counter, DataTag, Delta, Dialog, EventLanes, FaceKeys,
  FrequencyTag, Globe, Grid, Header, Heatmap, Label, Live, Log, Marker, Meter, MovementTrail, Panel, Playhead,
  Scale, Scope, Sparkline, Spectrum, StateLamp, Status, Switch, Table, Time, TimeAxis, Value, Waveform, WheelSelector,
  WheelSlot, useClockFps,
  type BlipKind, type ChatOutputReading, type Face, type GlobeBlip, type GridReading, type LogEntry, type MarkerShape, type TableColumn, type Tone,
  type Treatment, type Track
} from 'totemui-react'
import Choices from './Choices.js'
import Fps from './Fps.js'
import ReadoutChrome from './ReadoutChrome.js'
import { response } from './example.js'
import { directions, keys, parameters, targets } from './instrument/data.js'
import { clock, useSweep } from './motion.js'
import type { SharedCatalog } from './shared.js'
import './ReadoutSpecimens.css'

const tones = ['Paper', 'Muted', 'Blue', 'Green', 'Red', 'Pink'] as const
const faces = ['Blue', 'Green', 'Red', 'Pink'] as const
const faceKey: Record<string, string> = { Blue: 'J', Green: 'I', Red: 'L', Pink: 'K' }
const tracks: Track[] = [
  { id: 'kick', label: 'KCK', events: [4, 12, 20, 28, 36, 44, 52].map(time => ({ time, shape: 'square' })) },
  { id: 'snare', label: 'SNR', events: [8, 16, 32, 40, 56].map(time => ({ time, shape: 'dot' })) },
  { id: 'hat', label: 'HAT', events: Array.from({ length: 29 }, (_, i) => ({
    time: 2 * (i + 1), shape: 'tick', detail: i % 4 !== 3
  })) },
  { id: 'cue', label: 'CUE', events: [12, 36, 53].map(time => ({ time, shape: 'dot', tone: 'green' })) }
]
const entries: LogEntry[] = [
  { id: 1, time: 0, source: 'RX', text: 'LINK UP', level: 'good' },
  { id: 2, time: 4, source: 'RX', text: 'BURST 433.920' },
  { id: 3, time: 9, source: 'DEC', text: 'WEAK SYNC', level: 'warn' },
  { id: 4, time: 11, source: 'DEC', text: 'CRC MISMATCH', level: 'error' },
  { id: 5, time: 14, source: 'RX', text: 'BURST 434.150' },
  { id: 6, time: 15, source: 'DEC', text: 'PACKET OK', level: 'good' }
]
const columns: TableColumn[] = [
  { id: 'id', label: 'TRK' }, { id: 'kind', label: 'KIND' }, { id: 'x', label: 'X', align: 'end' },
  { id: 'y', label: 'Y', align: 'end' }, { id: 'value', label: 'SNR', align: 'end' }
]
const cities: GlobeBlip[] = [
  { id: 'mad', lat: 40.4, lon: -3.7, tag: 'MAD', label: 'Madrid', tone: 'pink' },
  { id: 'nyc', lat: 40.7, lon: -74, tag: 'NYC', label: 'New York', tone: 'blue' },
  { id: 'gru', lat: -23.5, lon: -46.6, tag: 'GRU', label: 'São Paulo', tone: 'red' },
  { id: 'nbo', lat: -1.3, lon: 36.8, tag: 'NBO', label: 'Nairobi' },
  { id: 'sin', lat: 1.4, lon: 103.8, tag: 'SIN', label: 'Singapore', tone: 'blue' }
]
const load = [
  { id: 'in', label: 'IN', samples: Array.from({ length: 48 }, (_, i) => 46 + 22 * Math.sin(i / 5) + 9 * Math.sin(i * 1.9)) },
  { id: 'out', label: 'OUT', samples: Array.from({ length: 48 }, (_, i) => 32 + 14 * Math.sin(i / 7 + 2) + 5 * Math.sin(i * 2.6)) }
]
const clip = Float32Array.from({ length: 6000 }, (_, i) => Math.sin(i * .9) * Math.exp(-(i % 1500) / 420) * (i < 3000 ? .9 : .6))
const hours = Array.from({ length: 12 }, (_, i) => String(i * 2).padStart(2, '0'))
const traffic = ['MON', 'TUE', 'WED', 'THU', 'FRI'].map((label, day) => ({
  id: label, label, values: hours.map((_, i) => Math.round(Math.max(0, 96 * Math.sin((i - 1.5) / 3.4) - day * 7 + 14 * Math.sin(i * 3 + day * 5))))
}))
const messages = {
  Info: ['CAPTURE ARMED', 'Waiting for a signal above the squelch.'], Good: ['LINK UP', 'Both channels locked.'],
  Warn: ['WEAK SYNC', 'Signal is 4 dB above the noise floor.'], Error: ['CRC MISMATCH', 'Packet 12 was dropped.']
} as const
const stamp = new Date('2026-12-19T13:04:32Z')
const bounds = { min: -64, max: 64 }

export default function ReadoutSpecimens({ family, shared }: { family: string; shared: SharedCatalog }) {
  const fps = useClockFps(clock)
  const [om, setOm] = useState<Record<string, boolean>>({})
  const [plotted, setPlotted] = useState('Line')
  const [read, setRead] = useState<number>()
  const [part, setPart] = useState('Whole')
  const [heat, setHeat] = useState('Blue')
  const [level, setLevel] = useState<keyof typeof messages>('Info')
  const [mood, setMood] = useState('Neutral')
  const [asking, setAsking] = useState(false)
  const [tone, setTone] = useState('Paper')
  const [input, setInput] = useState('Key')
  const [face, setFace] = useState('Blue')
  const [style, setStyle] = useState('Inverse')
  const [format, setFormat] = useState('Clock')
  const [layout, setLayout] = useState('Horizontal')
  const [systemChoice, setSystemChoice] = useState('Cartesian')
  const [displayChoice, setDisplayChoice] = useState('Grid')
  const [orientation, setOrientation] = useState('Horizontal')
  const [fill, setFill] = useState('Continuous')
  const [plot, setPlot] = useState('Line')
  const [path, setPath] = useState('Fading')
  const [stack, setStack] = useState('Inline')
  const [titleStyle, setTitleStyle] = useState('Tab')
  const [treatment, setTreatment] = useState('Inverse')
  const [chip, setChip] = useState('Inverse')
  const [freq, setFreq] = useState('Selected')
  const [shape, setShape] = useState('Diamond')
  const [density, setDensity] = useState('Full')
  const [play, setPlay] = useState('Checker')
  const [ticks, setTicks] = useState('None')
  const [accent, setAccent] = useState('Neutral')
  const [slotState, setSlotState] = useState('Selected')
  const [edge, setEdge] = useState('Square')
  const [faceStyle, setFaceStyle] = useState('Legend')
  const [sweep, setSweep] = useState('Scanning')
  const [projection, setProjection] = useState('Globe')
  const [region, setRegion] = useState<string>()
  const [city, setCity] = useState('mad')
  const [tag, setTag] = useState('Selected')
  const [kind, setKind] = useState('Tick')
  const [ctrl, setCtrl] = useState('Panel')
  const [highlightChoice, setHighlightChoice] = useState('Marker')
  const [sizePick, setSizePick] = useState('Compact')
  const [curve, setCurve] = useState('Linear')
  const [detail, setDetail] = useState('Full')
  const [rows, setRows] = useState('Selectable')
  const [track, setTrack] = useState('02')
  const [divisions, setDivisions] = useState(false)
  const [showId, setShowId] = useState(true)
  const [segmented, setSegmented] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [content, setContent] = useState(true)
  const [third, setThird] = useState(true)
  const [lampChoice, setLampChoice] = useState<string | null>(null)
  const [livePick, setLivePick] = useState<string | null>(null)
  const { angle, observe } = useSweep(sweep === 'Scanning')

  // A change in the shared state clears the local choice.
  const [lastActive, setLastActive] = useState(shared.active)
  if (shared.active !== lastActive) {
    setLastActive(shared.active)
    if (lampChoice !== 'Selected' && lampChoice !== 'Pending') setLampChoice(null)
  }
  const [lastPlayback, setLastPlayback] = useState(shared.playback)
  if (shared.playback !== lastPlayback) {
    setLastPlayback(shared.playback)
    setLivePick(null)
  }

  const toneValue = tone.toLowerCase() as Tone
  const faceValue = face.toLowerCase() as Face
  const inputValue = input.toLowerCase() as 'key' | 'chord' | 'gamepad' | 'midi'
  const bindingKeys = inputValue === 'midi' ? ['CC 07'] : inputValue === 'chord' ? ['SHIFT', faceKey[face]] : [faceKey[face]]
  const system = systemChoice.toLowerCase() as GridReading['system']
  const display = displayChoice.toLowerCase() as GridReading['display']
  const highlight = highlightChoice.toLowerCase() as ChatOutputReading['highlight']
  const size = sizePick.toLowerCase() as ChatOutputReading['size']
  const markerShape = shape.toLowerCase() as MarkerShape
  const wheelChoice = shared.wheelSelection[0].toUpperCase() + shared.wheelSelection.slice(1)
  const blipKind = kind.toLowerCase() as BlipKind
  const lamp = lampChoice ?? (shared.active ? 'On' : 'Off')
  const liveFollow = shared.liveFromPlayback === 'live' ? 'Live' : shared.liveFromPlayback === 'offline' ? 'Offline' : 'Held'
  const live = livePick ?? liveFollow
  const slotItem = directions.find(item => item.id === shared.wheelSelection) ?? directions[2]
  const spectra = Array.from({ length: 16 }, (_, age) => Array.from({ length: 80 }, (_, i) => {
    const near = (at: number, width: number) => Math.exp(-(((i - at) / width) ** 2))
    return shared.gain * (.12 + near(22, 3) + .7 * near(48 + age / 3, 2) + .35 * near(66, 5)) * (.8 + .2 * Math.sin(i * 2.3 + age * 1.7))
  }))
  const counterCurrent = shared.hits > 0 ? shared.hits : shared.used

  return (
    <div className="demo-ReadoutSpecimens entry">
      {family === 'Label' && <>
        <Choices axis="Tone" values={tones} value={tone} onValueChange={setTone} />
        <Switch id="LABEL-ID" label="ID" checked={showId} onCheckedChange={setShowId} />
        <ReadoutChrome omKeys={['Rule', 'Id']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Label text="GAIN" tone={toneValue} om={{ rule: om.Rule, id: (showId || om.Id) && '01' }} />
        </div>
      </>}
      {family === 'Binding' && <>
        <Choices axis="Input" values={['Key', 'Chord', 'Gamepad', 'MIDI']} value={input} onValueChange={setInput} />
        <Choices axis="Face" values={faces} value={face} onValueChange={setFace} />
        <ReadoutChrome omKeys={['Channel', 'Action']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Binding input={inputValue} face={faceValue} keys={bindingKeys}
            om={{ channel: om.Channel && 'CH 1', action: om.Action && 'CONFIRM' }} />
        </div>
      </>}
      {family === 'Value' && <>
        <Choices axis="Style" values={['Inverse', 'Plain', 'Accent']} value={style} onValueChange={setStyle} />
        <ReadoutChrome omKeys={['Prefix', 'Unit']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Value value={shared.gain} treatment={style.toLowerCase() as Treatment}
            om={{ prefix: om.Prefix && 'GAIN', unit: om.Unit && '%' }} />
        </div>
      </>}
      {family === 'Time' && <>
        <div className="demo-ReadoutSpecimens time-format">
          <Choices axis="Format" values={['Clock', 'Relative', 'Elapsed', 'Remaining']} value={format} onValueChange={setFormat} />
        </div>
        <ReadoutChrome omKeys={['Label', 'Fraction']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          {format === 'Clock'
            ? <Time key="clock" format="clock" value={stamp} om={{ label: om.Label, fraction: om.Fraction }} />
            : <Time key="seconds" format={format.toLowerCase() as 'relative' | 'elapsed' | 'remaining'} value={shared.playhead}
                om={{ label: om.Label, fraction: om.Fraction }} />}
        </div>
      </>}
      {family === 'StateLamp' && <>
        <Choices axis="State" values={['On', 'Off', 'Selected', 'Pending']} value={lamp} onValueChange={setLampChoice} />
        <ReadoutChrome omKeys={['Word', 'Elapsed']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <StateLamp state={lamp.toLowerCase() as 'on' | 'off' | 'selected' | 'pending'}
            om={{ word: om.Word !== false, elapsed: om.Elapsed && 0 }} />
        </div>
      </>}
      {family === 'Scale' && <>
        <Choices axis="Layout" values={['Horizontal', 'Vertical']} value={layout} onValueChange={setLayout} />
        <Switch id="SCALE-DIVISIONS" label="DIVISIONS" checked={divisions} onCheckedChange={setDivisions} />
        <ReadoutChrome omKeys={['Labels', 'Limits', 'Divisions']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Scale orientation={layout.toLowerCase() as 'horizontal' | 'vertical'}
            om={{ labels: om.Labels !== false, limits: om.Limits !== false, divisions: divisions || om.Divisions }} />
        </div>
      </>}
      {family === 'Grid' && <>
        <div className="demo-ReadoutSpecimens" data-catalog-axis="System">
          <Choices axis="System" values={['Cartesian', 'Polar']} value={systemChoice} onValueChange={setSystemChoice} />
        </div>
        <div className="demo-ReadoutSpecimens" data-catalog-axis="Display">
          <Choices axis="Display" values={['Grid', 'Coordinates', 'Both']} value={displayChoice} onValueChange={setDisplayChoice} />
        </div>
        <ReadoutChrome omKeys={['Axes', 'Center', 'Divisions', 'Point', 'Previous', 'Distance', 'Trail', 'System']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Grid system={system} display={display} point={shared.point} previous={shared.previous} xRange={bounds} yRange={bounds}
            om={{ axes: om.Axes !== false, center: om.Center !== false, divisions: om.Divisions !== false,
              point: om.Point, previous: om.Previous, distance: om.Distance && 'radius', trail: om.Trail, system: om.System }} />
        </div>
      </>}
      {family === 'Meter' && <>
        <Choices axis="Orientation" values={['Horizontal', 'Vertical']} value={orientation} onValueChange={setOrientation} />
        <Choices axis="Fill" values={['Continuous', 'Segmented']} value={fill} onValueChange={setFill} />
        <Switch id="METER-SEGMENTED" label="SEGMENTED" checked={segmented} onCheckedChange={setSegmented} />
        <ReadoutChrome omKeys={['Scale', 'Threshold', 'Peak']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Meter value={shared.gain} aria-label="Gain level"
            orientation={orientation.toLowerCase() as 'horizontal' | 'vertical'}
            fill={(segmented || fill === 'Segmented') ? 'segmented' : 'continuous'}
            om={{
              scale: om.Scale !== false,
              threshold: om.Threshold === false ? undefined : 85,
              peak: om.Peak === false ? undefined : 90
            }} />
        </div>
        <Value value={shared.gain} om={{ unit: '%' }} />
      </>}
      {family === 'Sparkline' && <>
        <Choices axis="Plot" values={['Line', 'Stepped', 'Bars', 'Filled']} value={plot} onValueChange={setPlot} />
        <ReadoutChrome omKeys={['Window', 'Latest', 'Extrema']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Sparkline samples={shared.samples} plot={plot.toLowerCase() as 'line' | 'stepped' | 'bars' | 'filled'}
            om={{ window: om.Window && 10, latest: om.Latest !== false, extrema: om.Extrema }} />
        </div>
      </>}
      {family === 'MovementTrail' && <>
        <Choices axis="Path" values={['Fading', 'Solid']} value={path} onValueChange={setPath} />
        <ReadoutChrome omKeys={['Grid', 'Points', 'Previous']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <MovementTrail points={shared.points} path={path.toLowerCase() as 'fading' | 'solid'}
            om={{ grid: om.Grid, points: om.Points !== false, previous: om.Previous !== false }} />
        </div>
      </>}
      {family === 'Counter' && <>
        <Choices axis="Layout" values={['Inline', 'Stacked']} value={stack} onValueChange={setStack} />
        <ReadoutChrome omKeys={['Remaining']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Counter current={counterCurrent} total={1000} layout={stack.toLowerCase() as 'inline' | 'stacked'}
            om={{ remaining: om.Remaining }} />
        </div>
      </>}
      {family === 'Delta' && <>
        <Choices axis="Layout" values={['Inline', 'Stacked']} value={stack} onValueChange={setStack} />
        <ReadoutChrome omKeys={['Current']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Delta baseline={shared.baseline} current={shared.gain} layout={stack.toLowerCase() as 'inline' | 'stacked'}
            om={{ current: om.Current }} />
        </div>
      </>}
      {family === 'Panel' && <>
        <Choices axis="TitleStyle" values={['Tab', 'Caption']} value={titleStyle} onValueChange={setTitleStyle} />
        <Switch id="PANEL-CONTENT" label="CONTENT" checked={content} onCheckedChange={setContent} />
        <ReadoutChrome omKeys={['Content']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Panel title="PAN" titleStyle={titleStyle.toLowerCase() as 'tab' | 'caption'} om={{ content: content && om.Content !== false }}>
            <Value value={shared.point.x} treatment="plain" />
          </Panel>
        </div>
      </>}
      {family === 'Header' && <>
        <Choices axis="Style" values={['Inverse', 'Plain']} value={treatment} onValueChange={setTreatment} />
        <ReadoutChrome omKeys={['Keys', 'Status', 'Readouts']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Header title="TOTEMUI" treatment={treatment.toLowerCase() as 'inverse' | 'plain'}
            om={{
              keys: om.Keys === false ? false : { keys },
              status: om.Status === false ? false : 'READY',
              readouts: om.Readouts === false ? false : { simulation: 15, motion: fps }
            }} />
        </div>
      </>}
      {family === 'Status' && <>
        <Choices axis="Values" values={['Inverse', 'Plain', 'Accent']} value={treatment} onValueChange={setTreatment} />
        <ReadoutChrome omKeys={['Footer']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Status items={parameters} treatment={treatment.toLowerCase() as Treatment}
            om={{ footer: om.Footer === false ? false : { rate: 122, depth: 49 } }} />
        </div>
      </>}
      {family === 'Chip' && <>
        <Choices axis="Style" values={['Inverse', 'Plain', 'Accent']} value={chip} onValueChange={setChip} />
        <div className="demo-ReadoutSpecimens specimen">
          <Chip label="GAIN" value="0.72" treatment={chip.toLowerCase() as Treatment} />
        </div>
      </>}
      {family === 'FrequencyTag' && <>
        <Choices axis="State" values={['Selected', 'Idle', 'Live']} value={freq} onValueChange={setFreq} />
        <ReadoutChrome omKeys={['Leader']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <FrequencyTag frequency="120.10" state={freq.toLowerCase() as 'selected' | 'idle' | 'live'}
            om={{ leader: om.Leader !== false }} />
        </div>
      </>}
      {family === 'Marker' && <>
        <Choices axis="Shape" values={['Square', 'Tick', 'Dot', 'Diamond', 'Cross', 'Chevron', 'Plus', 'Rise', 'Outline', 'Bar', 'Peak', 'Cap']}
          value={shape} onValueChange={setShape} columns={4} />
        <div className="demo-ReadoutSpecimens specimen">
          <Marker shape={markerShape} />
        </div>
      </>}
      {family === 'EventLanes' && <>
        <Choices axis="Density" values={['Full', 'Sparse']} value={density} onValueChange={setDensity} />
        <ReadoutChrome omKeys={['Playhead', 'Labels']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <EventLanes tracks={tracks} window={[0, 60]} density={density.toLowerCase() as 'full' | 'sparse'}
            om={{ playhead: om.Playhead === false ? false : { at: shared.playhead }, labels: om.Labels !== false }} />
        </div>
      </>}
      {family === 'Playhead' && <>
        <Choices axis="Style" values={['Checker', 'Solid', 'Overlay']} value={play} onValueChange={setPlay} />
        <ReadoutChrome omKeys={['Now']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen strip" style={{ '--at': shared.playhead / 60 * 100 } as CSSProperties}>
          <div className="demo-ReadoutSpecimens reference" aria-hidden="true" />
          <div className="demo-ReadoutSpecimens playhead-at">
            <Playhead treatment={play.toLowerCase() as 'checker' | 'solid' | 'overlay'} om={{ now: om.Now !== false }} />
          </div>
        </div>
      </>}
      {family === 'TimeAxis' && <>
        <Choices axis="Ticks" values={['None', 'Major']} value={ticks} onValueChange={setTicks} />
        <ReadoutChrome omKeys={['Clock']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <TimeAxis elapsed={shared.playhead} span={60} ticks={ticks.toLowerCase() as 'none' | 'major'}
            om={{ clock: om.Clock && stamp }} />
        </div>
      </>}
      {family === 'Callout' && <>
        <Choices axis="Accent" values={['Neutral', 'Signal', 'Secondary']} value={accent} onValueChange={setAccent} />
        <Switch id="CALL-THIRD" label="THIRD" checked={third} onCheckedChange={setThird} />
        <ReadoutChrome omKeys={['Third']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Callout accent={accent.toLowerCase() as 'neutral' | 'signal' | 'secondary'}
            lines={['SIG 35', 'SNR -7', 'DUR 6.9s']} om={{ third: third && om.Third !== false }} />
        </div>
      </>}
      {family === 'Live' && <>
        <Choices axis="State" values={['Live', 'Held', 'Offline']} value={live} onValueChange={setLivePick} />
        <ReadoutChrome omKeys={['Word']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Live state={live.toLowerCase() as 'live' | 'held' | 'offline'} om={{ word: om.Word !== false }} />
        </div>
      </>}
      {family === 'WheelSlot' && <>
        <Choices axis="State" values={['Selected', 'Idle']} value={slotState} onValueChange={setSlotState} />
        <Choices axis="Edge" values={['Square', 'Notched']} value={edge} onValueChange={setEdge} />
        <Switch id="WSLOT-PINNED" label="PINNED" checked={pinned} onCheckedChange={setPinned} />
        <ReadoutChrome omKeys={['Pinned']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <WheelSlot label={slotItem.label} state={slotState.toLowerCase() as 'selected' | 'idle'}
            edge={edge.toLowerCase() as 'square' | 'notched'} om={{ pinned: pinned || om.Pinned }} />
        </div>
      </>}
      {family === 'IdeaWheel' && <>
        <Choices axis="Selection" values={['Fork', 'Expand', 'Reframe', 'Branch', 'Hold', 'Cut', 'Cite', 'Synth']}
          value={wheelChoice} onValueChange={next => shared.setWheelSelection(next.toLowerCase())} />
        <ReadoutChrome omKeys={['Needle', 'Caption']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <WheelSelector label="Idea direction" items={directions} value={slotItem.id} onValueChange={shared.setWheelSelection}
            om={{ slots: false, needle: om.Needle !== false, caption: om.Caption !== false }} />
        </div>
      </>}
      {family === 'FaceKeys' && <>
        <Choices axis="Style" values={['Legend', 'Keys', 'Inline']} value={faceStyle} onValueChange={setFaceStyle} />
        <div className="demo-ReadoutSpecimens specimen">
          <FaceKeys title="TOTEMUI" keys={keys} layout={faceStyle.toLowerCase() as 'legend' | 'keys' | 'inline'} />
        </div>
      </>}
      {family === 'Scope' && <>
        <Choices axis="Sweep" values={['Scanning', 'Still']} value={sweep} onValueChange={setSweep} />
        <ReadoutChrome omKeys={['Tags', 'Range', 'Caption']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen" ref={observe}>
          <Scope angle={angle} blips={targets} sweep={sweep.toLowerCase() as 'scanning' | 'still'}
            om={{ tags: om.Tags, rangeGrid: om.Range !== false, caption: om.Caption }} />
        </div>
      </>}
      {family === 'Globe' && <>
        <Choices axis="Projection" values={['Globe', 'Flat']} value={projection} onValueChange={setProjection} />
        <ReadoutChrome omKeys={['Tags', 'Coordinates', ...projection === 'Globe' ? ['Dial'] : ['Axis']]} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Globe projection={projection.toLowerCase() as 'globe' | 'flat'} size={projection === 'Globe' ? 184 : 256} drag
            blips={cities} selected={city} onSelectedChange={setCity} region={region} onRegionChange={setRegion}
            routes={cities.slice(1).map(({ id }) => ({ from: 'mad', to: id }))}
            om={{ tags: om.Tags, coordinates: om.Coordinates, dial: om.Dial, axis: om.Axis }} />
        </div>
      </>}
      {family === 'DataTag' && <>
        <Choices axis="State" values={['Selected', 'Idle', 'Pinned']} value={tag} onValueChange={setTag} />
        <ReadoutChrome omKeys={['Value', 'Leader']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <DataTag title="IDEA 05" value={85} state={tag.toLowerCase() as 'selected' | 'idle' | 'pinned'}
            om={{ value: om.Value !== false, leader: om.Leader !== false }} />
        </div>
      </>}
      {family === 'Blip' && <>
        <Choices axis="Kind" values={['Tick', 'Chevron', 'Cross', 'Plus', 'Dot', 'Diamond']} value={kind} onValueChange={setKind} />
        <div className="demo-ReadoutSpecimens specimen">
          <Blip kind={blipKind} />
        </div>
      </>}
      {family === 'Controls' && <>
        <Choices axis="Layout" values={['Panel', 'Inline']} value={ctrl} onValueChange={setCtrl} />
        <div className="demo-ReadoutSpecimens specimen">
          <Controls palette="GLACIER" motion={fps + ' FPS'} variants={ctrl === 'Inline' ? 'PX 5' : 'PX 4'}
            layout={ctrl.toLowerCase() as 'panel' | 'inline'} motionControl={<Fps />} />
        </div>
      </>}
      {family === 'ChatOutput' && <>
        <div className="demo-ReadoutSpecimens" data-catalog-axis="Highlight">
          <Choices axis="Highlight" values={['Marker', 'Ink', 'Off']} value={highlightChoice} onValueChange={setHighlightChoice} />
        </div>
        <div className="demo-ReadoutSpecimens" data-catalog-axis="Size">
          <Choices axis="Size" values={['Reading', 'Compact']} value={sizePick} onValueChange={setSizePick} />
        </div>
        <ReadoutChrome omKeys={['Header', 'Time', 'Streaming']} om={om} onOmChange={setOm} />
        <div className={'demo-ReadoutSpecimens chat specimen' + (size === 'reading' ? ' reading' : '')}>
          <ChatOutput runs={response} highlight={highlight} size={size}
            om={{ header: om.Header === false ? false : 'TOTEMUI', time: om.Time === false ? false : 12, streaming: om.Streaming }} />
        </div>
      </>}
      {family === 'Spectrum' && <>
        <Choices axis="Curve" values={['Linear', 'Log']} value={curve} onValueChange={setCurve} />
        <ReadoutChrome omKeys={['Peaks', 'Axis', 'Waterfall', 'Band', 'Cursor']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Spectrum samples={spectra[0]} range={[20, 20000]} curve={curve.toLowerCase() as 'linear' | 'log'} width={200}
            band={om.Band === false ? undefined : [4000, 8000]} cursor={om.Cursor === false ? undefined : 5600}
            om={{
              peaks: om.Peaks !== false && spectra[0].map((_, i) => Math.max(...spectra.map(row => row[i]))),
              axis: om.Axis !== false && { format: hz => hz < 1000 ? String(hz) : Math.round(hz / 1000) + 'K' },
              waterfall: om.Waterfall !== false && spectra
            }} />
        </div>
      </>}
      {family === 'Log' && <>
        <Choices axis="Detail" values={['Full', 'Bare']} value={detail} onValueChange={setDetail} />
        <ReadoutChrome omKeys={['Time', 'Level', 'Source']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Log label="Decoder log" entries={entries} lines={5} data-detail={detail.toLowerCase()} style={{ '--tt-log-width': '260px' } as CSSProperties}
            om={detail === 'Full' && { time: om.Time !== false, level: om.Level !== false, source: om.Source !== false }} />
        </div>
      </>}
      {family === 'Table' && <>
        <Choices axis="Rows" values={['Selectable', 'Static']} value={rows} onValueChange={setRows} />
        <ReadoutChrome omKeys={['Header', 'Rules']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Table label="Targets" columns={columns} selected={rows === 'Selectable' ? track : undefined}
            onSelectedChange={rows === 'Selectable' ? setTrack : undefined}
            rows={targets.map(target => ({
              id: target.id, tone: target.value < 50 ? 'red' : undefined,
              cells: { id: target.id, kind: target.kind.toUpperCase(), x: target.point.x, y: target.point.y, value: target.value }
            }))}
            om={{ header: om.Header !== false, rules: om.Rules }} />
        </div>
      </>}
      {family === 'Chart' && <>
        <Choices axis="Plot" values={['Line', 'Stepped', 'Filled']} value={plotted} onValueChange={setPlotted} />
        <ReadoutChrome omKeys={['Legend', 'Scale', 'Axis', 'Grid', 'Threshold']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Chart label="Throughput" series={load} plot={plotted.toLowerCase() as 'line' | 'stepped' | 'filled'} width={230} height={90} range={[-48, 0]}
            cursor={read} onCursorChange={setRead} format={n => n.toFixed(0)}
            om={{
              legend: om.Legend !== false, scale: om.Scale !== false && { ticks: [0, 50, 100] }, axis: om.Axis !== false && { ticks: [-48, -24, 0] },
              grid: om.Grid !== false, threshold: om.Threshold ? 80 : undefined
            }} />
        </div>
      </>}
      {family === 'Waveform' && <>
        <Choices axis="Range" values={['Whole', 'Selected']} value={part} onValueChange={setPart} />
        <div className="demo-ReadoutSpecimens specimen">
          <Waveform samples={clip} duration={60} position={shared.playhead} selection={part === 'Selected' ? shared.loop : undefined} data-range={part.toLowerCase()} />
        </div>
      </>}
      {family === 'Heatmap' && <>
        <Choices axis="Tone" values={faces} value={heat} onValueChange={setHeat} />
        <ReadoutChrome omKeys={['Labels', 'Key']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Heatmap label="Traffic by hour" rows={traffic} columns={hours} tone={heat.toLowerCase() as Face} cell={18}
            om={{ labels: om.Labels !== false, columns: 2, key: om.Key }} />
        </div>
      </>}
      {family === 'Alert' && <>
        <Choices axis="Level" values={['Info', 'Good', 'Warn', 'Error']} value={level} onValueChange={next => setLevel(next as keyof typeof messages)} />
        <ReadoutChrome omKeys={['Dismiss']} om={om} onOmChange={setOm} />
        <div className="demo-ReadoutSpecimens specimen">
          <Alert title={messages[level][0]} level={level.toLowerCase() as 'info'} onDismiss={om.Dismiss ? () => setOm({}) : undefined}>{messages[level][1]}</Alert>
        </div>
      </>}
      {family === 'Dialog' && <>
        <Choices axis="Tone" values={['Neutral', 'Danger']} value={mood} onValueChange={setMood} />
        <div className="demo-ReadoutSpecimens specimen">
          <Button action="OPEN DIALOG" onClick={() => setAsking(true)} />
          <Dialog title="CLEAR THE LOG" open={asking} onOpenChange={setAsking} tone={mood.toLowerCase() as 'neutral'}
            actions={<><Button action="KEEP" onClick={() => setAsking(false)} /><Button action="CLEAR" onClick={() => setAsking(false)} /></>}>
            All 6 entries will be removed.
          </Dialog>
        </div>
      </>}
    </div>
  )
}
