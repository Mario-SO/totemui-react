import { useRef, useState } from 'react'
import {
  Binding, Fader, Label, Layer, ParallaxContext, StateLamp, Switch, Value, useBindings,
  type ParallaxInput, type SwitchReading
} from 'totemui-react'
import Choices from './Choices.js'
import { clock } from './motion.js'
import './HelperSpecimens.css'

const travel = 4
const manual = { x: 0.6, y: -0.4 }

const settingLabel = (r: SwitchReading) =>
  <label className="demo-HelperSpecimens" htmlFor={r.label}><Label text={r.label} tone="muted" /></label>

const chords = [
  { keys: ['1'], chord: '1', face: 'blue' }, { keys: ['2'], chord: '2', face: 'green' },
  { keys: ['SHIFT', '3'], chord: 'Shift+Digit3', face: 'pink' }
] as const

function Bindings() {
  const [target, setTarget] = useState('Page')
  const [counts, setCounts] = useState([0, 0, 0])
  const [last, setLast] = useState(-1)
  const field = useRef<HTMLDivElement>(null)
  const press = (i: number) => { setLast(i); setCounts(counts => counts.map((n, j) => n + Number(i === j))) }
  const shortcuts = { 1: () => press(0), 2: () => press(1), 'Shift+Digit3': () => press(2) }
  useBindings(target === 'Page' ? shortcuts : {})
  useBindings(target === 'Field' ? shortcuts : {}, field)

  return <>
    <Choices axis="Target" values={['Page', 'Field']} value={target} onValueChange={setTarget} />
    <div ref={field} className="demo-HelperSpecimens keys" data-catalog-live="" tabIndex={target === 'Field' ? 0 : undefined}
      role="group" aria-label="Shortcuts">
      {chords.map((item, i) =>
        <div key={item.chord} className="demo-HelperSpecimens key">
          <StateLamp state={last === i ? 'on' : 'off'} om={false} />
          <Binding input={item.keys.length > 1 ? 'chord' : 'key'} keys={[...item.keys]} face={item.face} />
          <Value value={counts[i]} treatment="plain" />
        </div>)}
    </div>
    <p className="demo-HelperSpecimens note">
      {target === 'Page' ? 'Press a key anywhere on the page.' : 'Click the field first. Its keys work only while it holds focus.'}
    </p>
  </>
}

export default function HelperSpecimens({ family }: { family: string }) {
  const [motion, setMotion] = useState('On')
  const [inputChoice, setInputChoice] = useState('Pointer')
  const [disabled, setDisabled] = useState(false)
  const [depthChoice, setDepthChoice] = useState('Front')
  const [role, setRole] = useState('Interactive')
  const [gain, setGain] = useState(70)

  const moving = motion === 'On' && !disabled
  const input: ParallaxInput = inputChoice === 'Manual' ? { source: 'manual', x: manual.x, y: manual.y } : 'pointer'
  const depth = depthChoice === 'Back' ? -1 : depthChoice === 'Flat' ? 0 : 1
  const interactive = role === 'Interactive'

  return (
    <div className="demo-HelperSpecimens entry" data-catalog-helper={family}>
      {family === 'ParallaxContext' ? <>
        <Choices axis="Input" values={['Pointer', 'Manual']} value={inputChoice} onValueChange={setInputChoice} />
        <Choices axis="Motion" values={['On', 'Off']} value={motion} onValueChange={setMotion} />
        <Switch id="pctx-disabled" label="DISABLED" checked={disabled} onCheckedChange={setDisabled} leading={settingLabel} />
        <div className="demo-HelperSpecimens field" data-catalog-live="">
          <ParallaxContext clock={clock} travel={travel} disabled={!moving} input={input}>
            <Layer d={-1}>
              <div className="demo-HelperSpecimens backdrop" />
            </Layer>
            <div className="demo-HelperSpecimens still">
              <Label text="FIXED" tone="muted" />
              <Value treatment="plain" value={gain} om={{ unit: '%' }} />
            </div>
            <Layer d={1}>
              <div className="demo-HelperSpecimens marks" aria-hidden="true">
                <span className="demo-HelperSpecimens tick nw" />
                <span className="demo-HelperSpecimens tick ne" />
                <span className="demo-HelperSpecimens tick sw" />
                <span className="demo-HelperSpecimens tick se" />
              </div>
            </Layer>
          </ParallaxContext>
        </div>
        <p className="demo-HelperSpecimens note">Hover the field. Unwrapped children stay put. Decorative layers shift by whole pixels.</p>
        <a className="demo-HelperSpecimens trial" href="#parallax">Open parallax trial</a>
      </> : family === 'useBindings' ? <Bindings /> : family === 'Layer' && <>
        <Choices axis="Depth" values={['Back', 'Flat', 'Front']} value={depthChoice} onValueChange={setDepthChoice} />
        <Choices axis="Role" values={['Decorative', 'Interactive']} value={role} onValueChange={setRole} />
        <div className="demo-HelperSpecimens field" data-catalog-live="">
          <ParallaxContext clock={clock} travel={travel} input={input}>
            <Layer d={depth} interactive={interactive}>
              {interactive
                ? <Fader label="GAIN" aria-label="Helper layer gain" value={gain} onValueChange={setGain}
                    om={{ label: true, value: { om: { unit: '%' } } }} />
                : <div className="demo-HelperSpecimens plate">
                    <Label text="MARK" tone="pink" />
                  </div>}
            </Layer>
          </ParallaxContext>
        </div>
        <p className="demo-HelperSpecimens note">Decorative layers ignore the pointer. Interactive layers keep the wrapped fader usable.</p>
        <a className="demo-HelperSpecimens trial" href="#parallax">Open parallax trial</a>
      </>}
    </div>
  )
}
