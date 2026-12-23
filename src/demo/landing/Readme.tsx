import { useState, type CSSProperties, type ReactNode } from 'react'
import {
  Binding, Counter, Delta, Encoder, Fader, FrequencyTag, Label, Layer, Live, Marker,
  Meter, OptionRow, ParallaxContext, Scale, Scope, Sparkline, StateLamp, Stepper, Switch,
  TriggerPad, Value, WheelSelector, type Face
} from 'totemui-react'
import source from './readme.md?raw'
import { cx } from '../../lib/internal/part.js'
import { useSharedCatalog, type SharedCatalog } from '../shared.js'
import { clock, useSweep } from '../motion.js'
import { directions, targets } from '../instrument/data.js'
import Tracking from '../instrument/Tracking.js'
import SpiralPad from './SpiralPad.js'
import Code from './Code.js'
import './Readme.css'

type Example = (props: { shared: SharedCatalog }) => ReactNode

const notes = [
  { midi: 'C1', button: 'Cross', face: 'blue', action: 'KICK' },
  { midi: 'D1', button: 'Triangle', face: 'green', action: 'SNARE' },
  { midi: 'F#1', button: 'Circle', face: 'red', action: 'HAT' },
  { midi: 'A1', button: 'Square', face: 'pink', action: 'TOM' }
] as const

const terms: Record<string, Face> = {
  'UI instrumentation': 'blue', 'MIDI controller': 'green', DualSense: 'pink',
  'Optionally Maximal Readouts': 'red', 'Optionally Maximal': 'pink', OM: 'pink',
  'level of detail': 'pink', HUD: 'red',
  Signals: 'blue', inputs: 'blue', Readouts: 'green', outputs: 'green',
  OMRO: 'red', standalone: 'green'
}
const marker = new Set(['UI instrumentation', 'Optionally Maximal', 'Signals', 'Readouts', 'OMRO'])
const termPattern = new RegExp(`\\b(${Object.keys(terms).join('|')})\\b`)

function Instruments({ shared }: { shared: SharedCatalog }) {
  const { angle, observe } = useSweep(true)
  const wave = Array.from({ length: 165 }, (_, i) =>
    shared.gain * (Math.sin(i * .15) + .25 * Math.sin(i * .45)))

  return <>
    <div className="demo-Readme" ref={observe}>
      <Scope blips={targets} angle={angle} />
    </div>
    <div className="demo-Readme stack">
      <Sparkline samples={wave} min={-100} max={100} om={false} />
      <FrequencyTag frequency="440.00" state="live" />
    </div>
    <div className="demo-Readme stack">
      <Fader label="GAIN" value={shared.gain} onValueChange={shared.setGain}
        om={{ label: true, value: true, scale: true }} />
      <Meter value={shared.gain} om={{ peak: Math.max(...shared.samples), scale: false }} />
    </div>
  </>
}

function Controllers() {
  const [counts, setCounts] = useState(() => notes.map(() => 0))

  return (
    <div className="demo-Readme bindings">
      <Label text="MIDI" tone="muted" />
      {notes.map(note => <Binding key={note.midi} input="midi" keys={[note.midi]} face={note.face} />)}
      <Label text="DUALSENSE" tone="muted" />
      {notes.map(note => <Binding key={note.button} input="gamepad" keys={[note.button]} face={note.face} />)}
      <Label text="PAD" tone="muted" />
      {notes.map((note, i) => <TriggerPad key={note.action} action={note.action}
        onHit={() => setCounts(counts => counts.map((count, j) => j === i ? count + 1 : count))} />)}
      <Label text="HITS" tone="muted" />
      {counts.map((count, i) => <Value key={i} value={count} treatment={count ? 'inverse' : 'plain'} />)}
    </div>
  )
}

function Density({ shared }: { shared: SharedCatalog }) {
  return <>
    <Fader label="Gain" value={shared.gain} onValueChange={shared.setGain} />
    <Fader label="GAIN" value={shared.gain} onValueChange={shared.setGain}
      om={{ label: true, value: { om: { unit: '%' } }, scale: true }} />
    <Fader label="GAIN" value={shared.gain} onValueChange={shared.setGain}
      om={{
        label: true, value: { om: { unit: '%' } }, scale: true, history: { samples: shared.samples, plot: 'filled' },
        delta: { baseline: 50 }, peak: Math.max(...shared.samples)
      }} />
  </>
}

function Options({ shared }: { shared: SharedCatalog }) {
  const [grid, setGrid] = useState(true)
  const [trail, setTrail] = useState(true)
  const [coordinates, setCoordinates] = useState(true)

  return <>
    <div className="demo-Readme toggles">
      <OptionRow name="GRID" selected={grid} onSelectedChange={setGrid} />
      <OptionRow name="TRAIL" selected={trail} onSelectedChange={setTrail} />
      <OptionRow name="COORDINATES" selected={coordinates} onSelectedChange={setCoordinates} />
    </div>
    <SpiralPad shared={shared} grid={grid} trail={trail} coordinates={coordinates} />
  </>
}

function Hud() {
  return (
    <div className="demo-Readme hud">
      <WheelSelector label="Idea direction" items={directions} value="expand" />
      <Tracking />
    </div>
  )
}

function Categories({ shared }: { shared: SharedCatalog }) {
  return <>
    <div className="demo-Readme stack">
      <Label text="SIG" tone="blue" om={{ rule: true }} />
      <Fader label="Signal gain" value={shared.gain} onValueChange={shared.setGain} />
    </div>
    <span className="demo-Readme flow"><Marker shape="chevron" tone="paper" /></span>
    <div className="demo-Readme stack">
      <Label text="RO" tone="green" om={{ rule: true }} />
      <Meter value={shared.gain} fill="segmented" om={false} />
    </div>
  </>
}

function InputOutput({ shared }: { shared: SharedCatalog }) {
  return (
    <div className="demo-Readme pair">
      <Switch label="Monitor" checked={shared.active} onCheckedChange={shared.setActive} />
      <Marker shape="chevron" tone="green" />
      <StateLamp state={shared.active ? 'on' : 'off'} />
      <Stepper label="Step" value={shared.step} onValueChange={shared.setStep} min={1} max={16} />
      <Marker shape="chevron" tone="pink" />
      <Counter current={shared.step} total={16} />
      <Encoder label="Mix" value={shared.output} onValueChange={shared.setOutput} />
      <Marker shape="chevron" tone="blue" />
      <Value value={shared.output} om={{ unit: '%' }} />
    </div>
  )
}

function OptionalParts({ shared }: { shared: SharedCatalog }) {
  const [details, setDetails] = useState(true)

  return <>
    <OptionRow name="OM" selected={details} onSelectedChange={setDetails} />
    <Fader label="GAIN" value={shared.gain} onValueChange={shared.setGain}
      om={details && { label: true, value: true, scale: true, history: { samples: shared.samples, plot: 'stepped' } }} />
    <Meter value={shared.gain}
      om={details && { peak: Math.max(...shared.samples), scale: { om: { labels: true } } }} />
  </>
}

function Parts({ shared }: { shared: SharedCatalog }) {
  return <>
    <Label text="GAIN" tone="blue" />
    <Value value={shared.gain} />
    <Scale />
    <Sparkline samples={shared.samples} plot="stepped" om={false} />
  </>
}

function Standalone({ shared }: { shared: SharedCatalog }) {
  return <>
    <div className="demo-Readme stack">
      <Label text="GAIN" tone="muted" />
      <Value value={shared.gain} om={{ unit: '%' }} />
      <Delta current={shared.gain} baseline={50} />
    </div>
    <Sparkline samples={shared.samples} plot="filled" om={{ extrema: true, latest: false }} />
    <div className="demo-Readme stack">
      <Live state={shared.active ? 'live' : 'held'} />
      <Meter value={shared.active ? shared.gain : 0} om={{ peak: Math.max(...shared.samples), scale: false }} />
    </div>
  </>
}

function Motion({ shared }: { shared: SharedCatalog }) {
  return (
    <div className="demo-Readme parallax-demo">
      <ParallaxContext clock={clock} travel={4}>
        <Layer d={-1}>
          <div className="demo-Readme backdrop" />
        </Layer>
        <div className="demo-Readme stack">
          <Label text="GAIN" tone="muted" />
          <Value value={shared.gain} om={{ unit: '%' }} />
        </div>
        <Layer d={1} interactive>
          <Meter value={shared.gain} om={{ peak: Math.max(...shared.samples), scale: false }} />
        </Layer>
      </ParallaxContext>
    </div>
  )
}

// Use the README's prose directly. Each sentence of the opening sections has a matching live
// example below; the sections after them (quickstart, license) render as notes and code.
const examples: Example[][] = [
  [Instruments, Controllers],
  [Density, Options, Hud],
  [Categories, InputOutput, OptionalParts, Parts, Standalone, Motion]
]
const sections = source.trim().split(/^#+[ \t]+/m).filter(Boolean).map((block, i) => {
  const [title, ...lines] = block.trim().split(/\r?\n/)
  const body = lines.join('\n').trim()
  if (i < examples.length) return { title, sentences: body.split(/\n\s*\n|(?<=\.)\s+(?=[A-Z])/), notes: [] }
  const notes = body.split(/^(```[^\n]*\n[\s\S]*?^```)$/m).flatMap(part => {
    const fence = part.match(/^```([^\n]*)\n([\s\S]*?)\n?```$/)
    if (fence) return [{ code: true, lang: fence[1].trim(), text: fence[2] }]
    return part.split(/\n\s*\n/).map(text => text.trim()).filter(Boolean).map(text => ({ code: false, lang: '', text }))
  })
  return { title, sentences: [], notes }
})

function Sentence({ text }: { text: string }) {
  return (
    <p className="demo-Readme">
      {text.split(termPattern).map((part, i) => terms[part]
        ? <mark key={i} className={cx('demo-Readme', marker.has(part) && 'marker')}
            style={{ '--face': `var(--tt-${terms[part]})` } as CSSProperties}>{part}</mark>
        : part)}
    </p>
  )
}

export default function Readme() {
  const shared = useSharedCatalog()

  return (
    <article className="demo-Readme">
      {sections.flatMap((section, i) => {
        const Heading = i === 0 ? 'h1' : 'h2'
        return [
          <Heading key={section.title} className="demo-Readme">{section.title}</Heading>,
          ...section.sentences.flatMap((sentence, j) => {
            const Example = examples[i][j]
            return [
              <Sentence key={sentence} text={sentence} />,
              Example && <figure key={`${i}/${j}`} className="demo-Readme">
                <div className="demo-Readme example"><Example shared={shared} /></div>
              </figure>
            ]
          }),
          ...section.notes.map(note => note.code
            ? <Code key={note.text} code={note.text} lang={note.lang} />
            : <p key={note.text} className="demo-Readme note">{note.text}</p>)
        ]
      })}
      <p className="demo-Readme note">
        Ported from the original <a className="demo-Readme" href="https://github.com/iltimasd/totemui" rel="noopener"
          style={{ color: 'var(--tt-paper)' }}>TOTEMui for Svelte</a>.
      </p>
      <a className="demo-Readme catalog" href="#catalog">OPEN CATALOG <Marker shape="chevron" tone="blue" /></a>
    </article>
  )
}
