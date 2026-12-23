import { useState } from 'react'
import { Callout, Grid, MovementTrail, Panel, XYPad, type Point, type XYPadReading } from 'totemui-react'
import { movement } from '../src/demo/example.js'
import './PositionFixtures.css'

const point = { x: 12, y: 5 }
const xRange = { min: -16, max: 16, step: .5 }
const yRange = { min: -8, max: 8, step: .25 }
const previous = { x: 0, y: 5 }
const replace = (r: XYPadReading) => <span data-custom="">{r.value.x}</span>
const body = () => <span>Changed</span>

export default function PositionFixtures() {
  const [value, setValue] = useState<Point>(point)
  const [edits, setEdits] = useState<string[]>([])
  const [details, setDetails] = useState(true)
  const [disabled, setDisabled] = useState(false)

  return (
    <>
      <Grid />
      <Grid system="polar" />
      {(['cartesian', 'polar'] as const).flatMap(system => [
        <Grid key={system} system={system} display="coordinates" point={point} />,
        <Grid key={system + 'Both'} system={system} display="both" point={point} />
      ])}
      <MovementTrail points={movement} />
      <MovementTrail points={movement} path="solid" />
      <Panel title="SCOPE" />
      <Panel title="SCOPE" titleStyle="caption" />
      {(['neutral', 'signal', 'secondary'] as const).map(accent =>
        <Callout key={accent} accent={accent} lines={['SIG 35', 'SNR -7', 'DUR 6.9s']} />
      )}
      {[false, true].map(disabled =>
        <XYPad key={String(disabled)} label="Orbit" value={movement[movement.length - 1]} disabled={disabled} />
      )}

      <div className="test-PositionFixtures" id="spatial">
        <XYPad label="Move" value={value} onValueChange={setValue} xRange={xRange} yRange={yRange} disabled={disabled}
          om={details && { grid: true, coordinates: true, axisLabels: true,
            trail: { points: [previous] }, binding: { input: 'midi', keys: ['CC 07'] } }}
          onCommit={(v,e) => setEdits(list => [...list, v.x + '/' + v.y + '/' + e.source])}
          below={r => <output id="xy">{r.value.x}/{r.value.y}/{String(r.active)}</output>} />
        <output id="xy-edits">{edits.join(',')}</output>
        <button id="xy-detail" onClick={() => setDetails(!details)}>Pad details</button>
        <button id="xy-disable" onClick={() => setDisabled(!disabled)}>Pad lock</button>
        <button id="xy-set" onClick={() => setValue({ x: -12, y: -5 })}>Pad update</button>

        <Grid id="polar" display="both" system="polar" point={value} xRange={xRange} yRange={yRange} previous={previous}
          om={details && { point:true, previous:true, system:true, quadrants:{upperRight:'NE'}, distance:'travel', trail:true }} />
        <Grid id="radius" display="coordinates" point={value} om={{distance:'radius',system:true}} />
        <Grid id="supplied" trail={[previous,value]} om={{axes:false, center:false, divisions:false}} />
        <Grid id="quiet" trail={[previous,value]} om={{trail:false}} />
        <MovementTrail id="none" points={[]} />
        <MovementTrail id="single" points={[value]} om={{grid:true}} />
        <MovementTrail id="only" points={[previous,value]} om={false} />

        <XYPad label="Replace" value={value} om={{coordinates:replace, grid:replace, trail:replace, binding:replace, axisLabels:replace}} />
        <Panel id="filled" title="LIVE" om={{ content:details }}><div style={{width:152,height:60}}>Readout</div></Panel>
        <Panel id="swapped" title="HOST" om={{content:body}}>Hidden</Panel>
        <Callout id="short" lines={['NOW','0']} />
        <Callout id="extra" lines={['SIGNAL','0','Hidden']} om={{third:body}} />
      </div>
    </>
  )
}
