import { useState } from 'react'
import { Chip, WheelSlot, Blip, Header, Status, FrequencyTag, Controls, IdeaWheel, Scope } from 'totemui-react'
import { directions, keys, parameters } from '../src/demo/instrument/data.js'
import './InstrumentFixtures.css'

const treatments = ['inverse', 'plain', 'accent'] as const
const edges = ['square','notched'] as const
const states = ['selected','idle'] as const
const kinds = ['tick','chevron','cross','plus','dot','diamond'] as const
const custom = () => <span data-test="replacement">ALT</span>

export default function InstrumentFixtures() {
  const [selected, setSelected] = useState('hold')
  const [details, setDetails] = useState(true)
  const [angle, setAngle] = useState<number | undefined>(90)

  return (
    <>
      {treatments.flatMap(treatment => [
        <Chip key={'chip' + treatment} label="GAIN" value="0.72" treatment={treatment} />,
        <Status key={'status' + treatment} items={parameters} treatment={treatment} om={{footer:{rate:122,depth:49}}} />
      ])}
      {states.flatMap(state => edges.map(edge =>
        <WheelSlot key={state + edge} label="FORK" state={state} edge={edge} />
      ))}
      {kinds.map(kind => <Blip key={kind} kind={kind} />)}
      {(['selected','idle','live'] as const).map(state => <FrequencyTag key={state} frequency="134.95" state={state} />)}
      {(['inverse','plain'] as const).map(treatment =>
        <Header key={treatment} title="TOTEMUI" treatment={treatment}
          om={{keys:{keys},status:'READY',readouts:{simulation:15,motion:14}}} />
      )}
      <Controls palette="GLACIER" motion="15 FPS" variants="PX 4" />
      <Controls palette="GLACIER" motion="15 FPS" variants="PX 5" layout="inline" />
      {['fork','expand','reframe','branch','hold','cut','cite','synth'].map(selection =>
        <IdeaWheel key={selection} items={directions} selection={selection} />
      )}
      <Scope blips={[]} angle={0} />
      <Scope blips={[]} sweep="still" />

      <div className="test-InstrumentFixtures" id="readouts">
        <Header title="TEST" om={details && {keys:custom,status:custom,readouts:custom}} />
        <Status items={parameters} om={details && {footer:custom}} />
        <FrequencyTag frequency="130.00" om={{leader:details}} />
        <Blip kind="dot" tone="blue" />
        <WheelSlot label="HOLD" state={selected === 'hold' ? 'selected' : 'idle'} om={{pinned:true}} />
        <IdeaWheel items={directions} selection={selected} om={details && {caption:false}}
          below={r => <span id="selection">{r.selected?.label ?? 'NONE'}</span>} />
        <Scope blips={[{id:'contact', point:{x:-24,y:12}, kind:'cross', tag:'A1'}]} angle={angle}
          om={details && {tags:true,caption:custom}}
          below={r => <span id="angle">{r.angle}</span>} />
        <button onClick={() => setDetails(!details)}>Readout detail</button>
        <button onClick={() => setSelected('unknown')}>Clear selection</button>
        <button onClick={() => setAngle(angle === undefined ? 90 : undefined)}>Run sweep</button>
      </div>
    </>
  )
}
