import { useState } from 'react'
import { Binding, Button, Counter, DataTag, Encoder, FaceKeys, Fader, Live, OptionRow, Selector,
  Sparkline, StateLamp, Stepper, Switch, Time, TriggerPad } from 'totemui-react'
import Budget from '../src/demo/recipes/Budget.js'
import ChannelStrip from '../src/demo/recipes/ChannelStrip.js'
import ParameterMonitor from '../src/demo/recipes/ParameterMonitor.js'
import PerformancePad from '../src/demo/recipes/PerformancePad.js'
import './ChannelFixtures.css'

const assignments = [
  {key:'J',action:'CONFIRM',face:'blue'}, {key:'I',action:'LIVE',face:'green'},
  {key:'L',action:'EJECT',face:'red'}, {key:'K',action:'PIN',face:'pink'}
] as const
const samples = [38,42,32,35,48,52,45,45,60,80,68,35,18,25,40,45,35,50,60,52,65,90,78,62,65,55,60,70]
const plots = ['line','stepped','bars','filled'] as const
const inputs = ['key','chord','gamepad','midi'] as const
const padNumber = (value: number) => String(value).padStart(2,'0')
const key = { input: 'key', keys: ['K'], face: 'green' } as const
const stamp = { format: 'elapsed', value: 0 } as const

export default function ChannelFixtures() {
  const [mix, setMix] = useState(0.5)
  const [position, setPosition] = useState(1)
  const [commits, setCommits] = useState(0)
  const [hits, setHits] = useState(0)
  const [releases, setReleases] = useState(0)
  const [cancelled, setCancelled] = useState(0)
  const [disabled, setDisabled] = useState(false)
  const [mounted, setMounted] = useState(true)
  const [pressure, setPressure] = useState<number | null>(0)
  const [track, setTrack] = useState<number[]>([])

  return (
    <>
      <FaceKeys title="TOTEMUI" keys={assignments} />
      <FaceKeys layout="keys" keys={assignments} />
      <FaceKeys layout="inline" keys={assignments} />
      {plots.map(plot => <Sparkline key={plot} plot={plot} samples={samples} />)}
      <Time format="clock" value={new Date('2026-12-19T13:04:32.360Z')} />
      <Time format="relative" value={12.36} />
      <Time format="elapsed" value={12.36} />
      <Time format="remaining" value={12.36} />
      <Counter current={700} total={1000} />
      <Counter current={700} total={1000} layout="stacked" />
      {inputs.flatMap(input => assignments.map(({ key, face }) =>
        <Binding key={input + key} input={input} face={face}
          keys={input === 'midi' ? ['CC 07'] : input === 'chord' ? ['SHIFT',key] : [key]} />
      ))}
      <Live state="live" />
      <Live state="held" />
      <Live state="offline" />
      <DataTag title="IDEA 05" value={85} />
      <DataTag title="IDEA 05" value={85} state="idle" />
      <DataTag title="IDEA 05" value={85} state="pinned" />
      {[false,true].flatMap(disabled => [
        <Encoder key={'encoder' + disabled} label="MIX" value={0.72} max={1} step={0.01} disabled={disabled} />,
        <Stepper key={'stepper' + disabled} label="STEP" value={8} format={padNumber} disabled={disabled} />,
        <TriggerPad key={'pad' + disabled} action="HIT" disabled={disabled} />
      ])}

      <div className="test-ChannelFixtures recipe" id="Budget"><Budget used={700} total={1000} /><Budget used={900} total={1000} /></div>
      <div className="test-ChannelFixtures recipe" id="ParameterMonitor"><ParameterMonitor label="GAIN" baseline={60} samples={samples} window={10} /></div>
      <div className="test-ChannelFixtures recipe" id="ChannelStrip"><ChannelStrip gain={70} monitor samples={samples} output={50} /></div>
      <div className="test-ChannelFixtures recipe" id="PerformancePad"><PerformancePad /></div>
      <div className="test-ChannelFixtures" id="study">
        <Encoder id="mix" label="MIX" value={mix} onValueChange={setMix} max={1} step={0.1} sensitivity={8}
          om={{ label:true, value:true, secondaryValue:0, limits:true, step:true, delta:{baseline:0}, binding:key }}
          disabled={disabled} onCommit={() => setCommits(n => n + 1)} />
        <Stepper label="Bank" value={position} onValueChange={setPosition} min={0} max={2} defaultValue={0}
          om={{default:true, limits:true, label:true, delta:{baseline:0}, binding:key}} />
        {mounted &&
          <TriggerPad id="strike" action="TAP" shortcut="K" disabled={disabled} om={{hold:0, repeat:0, pressure:0, binding:key}}
            onHit={hit => { setHits(n => n + 1); setPressure(hit.pressure) }}
            onRelease={event => { setReleases(n => n + 1); if (event.cancelled) setCancelled(n => n + 1) }} />}
        <output id="mixStatus">{mix}/{commits}</output>
        <output id="padStatus">{hits}/{releases}/{cancelled}/{pressure ?? 'unknown'}</output>
        <output id="bankPosition">{position}</output>
        <Button action="DISABLE" onClick={() => setDisabled(!disabled)} />
        <Button action="MOUNT" onClick={() => setMounted(!mounted)} />
        <Button id="sample" action="SAMPLE" onClick={() => setTrack(track => [...track, track.length ? 105 : 0])}
          om={{count:0, binding:key, lastTrigger:stamp, activity:{state:'held'}}} />
        <Switch label="Gate" checked om={{lastChange:stamp, activity:{state:'offline'}, binding:key}} />
        <StateLamp state="on" om={{elapsed:0}} />
        <Selector label="Source" options={[{id:'a',label:'A'}]} value="a"
          om={{bindings:[key], trend:{samples:track}}} />
        <OptionRow name="Item" selected om={{binding:key, preview:{samples:track}}} />
        <Fader label="Level" value={42} om={{binding:key,history:{samples:track}}} />
        <Fader label="Level & latest" value={42} om={{history:{samples:track, om:{latest:true}}}} />
        <Sparkline samples={track} om={{window:0, extrema:true}} />
        <Counter current={1} total={1} om={{remaining:true}} />
        <Time format="remaining" value={60.29} om={{label:true, fraction:true}} />
        <DataTag title="ZERO" value={0} om={{leader:false}} />
        <Budget used={0} total={0} />
      </div>
    </>
  )
}
