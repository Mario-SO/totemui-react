import { useState } from 'react'
import { Playhead, TimeAxis, ChatOutput, EventLanes, type Track } from 'totemui-react'
import { Scrubber, RangeSelector, TextInput, Transport, Button, type Interval, type ChatOutputReading } from 'totemui-react'
import { response } from '../src/demo/example.js'
import SampleEditor from '../src/demo/recipes/SampleEditor.js'
import Trace from '../src/demo/recipes/Trace.js'
import './TimelineFixtures.css'

const playbackStates = ['paused', 'playing', 'stopped'] as const
const sentAt = new Date('2026-12-19T13:04:32Z')
const sizes = ['reading','compact'] as const
const highlights = ['marker','ink','off'] as const
const densities = ['full','sparse'] as const

const shapes = ['square', 'tick', 'dot', 'square', 'tick'] as const
const tracks: Track[] = ['EVT', 'SIG', 'ERR', 'IO'].map((label, i) => ({
  id: label, label,
  events: [18, 44, 73, 102, 128].map((time,j) => ({time, shape: shapes[j], detail: i % 2 !== j % 2}))
}))
const custom = () => <span data-trace="">TRACE</span>

export default function TimelineFixtures() {
  const [position, setPosition] = useState(24)
  const [sample, setSample] = useState(24)
  const [loop, setLoop] = useState<Interval>([12,36])
  const [collapsed, setCollapsed] = useState<Interval>([30,30])
  const [edits, setEdits] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [submits, setSubmits] = useState(0)
  const [counter, setCounter] = useState(true)
  const [capacity, setCapacity] = useState(false)
  const [extras, setExtras] = useState(true)
  const [runs, setRuns] = useState<ChatOutputReading['runs']>([{text:'Keep  this\n', highlight:'blue'}])
  const record = (entry: string) => setEdits(list => [...list, entry])

  return (
    <>
      <Playhead />
      <Playhead treatment="solid" />
      <Playhead treatment="overlay" />
      <TimeAxis elapsed={12} span={30} />
      <TimeAxis elapsed={12} span={30} ticks="major" />
      {[false, true].flatMap(disabled => [
        <Scrubber key={'seek' + disabled} label="SEEK" value={24} duration={60} disabled={disabled} />,
        <RangeSelector key={'loop' + disabled} label="LOOP" value={[12,36]} max={60} disabled={disabled} />,
        <TextInput key={'message' + disabled} label="MESSAGE" value="Use shorter steps." disabled={disabled} />
      ])}
      {playbackStates.flatMap(playback => [false,true].map(disabled =>
        <Transport key={playback + disabled} label="Playback" playback={playback} disabled={disabled}
          position={24} duration={60} onCommand={() => {}} />
      ))}
      {densities.map(density =>
        <EventLanes key={density} tracks={tracks} window={[0,173]} density={density} om={{playhead:{at:114}}} />
      )}
      <div id="SampleEditor" className="test-TimelineFixtures recipe"><SampleEditor position={position} onPositionChange={setPosition} /></div>
      <div id="Trace" className="test-TimelineFixtures recipe">
        <Trace sentAt={sentAt} instruction="Use shorter steps." cursor={6.4} />
        <Trace sentAt={sentAt} instruction="Use shorter steps." appliedAt={new Date(sentAt.getTime()+9100)}
          excerpt="Tap the key once." cursor={13.3} />
      </div>
      {highlights.flatMap(highlight => sizes.map(size =>
        <ChatOutput key={highlight + size} runs={response} highlight={highlight} size={size} om={{header:'TOTEMUI',time:12}} />
      ))}

      <div className="test-TimelineFixtures" id="timeline">
        <Scrubber label="Position" duration={60} value={sample} onValueChange={setSample}
          om={extras && {timecode:true, bufferedRange:[0,0], markers:[{time:0,shape:'tick'}]}}
          onCommit={(v,e) => record('seek/' + v + '/' + e.source)} />
        <RangeSelector label="Edit" value={loop} onValueChange={setLoop} max={60} minSpan={2} om={extras && {
          endpoints:true, span:true, scale:true, distribution:{samples:[10,60,20]}
        }} onCommit={(v,e) => record('edit/' + v.join('-') + '/' + e.source)} />
        <RangeSelector label="Collapsed" value={collapsed} onValueChange={setCollapsed} max={60} />
        <output id="positions">{sample}/{loop.join('-')}/{collapsed.join('-')}</output>
        <output id="timelineEdits">{edits.join(',')}</output>
        <Button action="Extras" onClick={() => setExtras(!extras)} />
        <TimeAxis elapsed={0} span={60} om={{clock:sentAt}} />
        <EventLanes tracks={[{id:'s',label:'ONE',events:[{time:0,shape:'dot'},{time:4,shape:'tick'}]}]}
          window={[0,3]} om={{playhead:{at:sample}}} />
        <form className="test-TimelineFixtures" onSubmit={e => { e.preventDefault(); setSubmits(n => n + 1) }}>
          <TextInput label="Instruction" name="instruction" value={message} onValueChange={setMessage} required
            onCommit={v => record('text/'+v)}
            om={{label:true, tokenCount:counter && { current:message.length,total:100 },
              budget: capacity && {value:message.length},trace:custom}} />
          <Button type="submit" action="Submit" />
          <output id="submission">{submits}/{message}</output>
        </form>
        <Button action="Counter" onClick={() => setCounter(!counter)} />
        <Button action="Capacity" onClick={() => setCapacity(!capacity)} />
        <ChatOutput runs={runs} size="compact" om={{time:0, streaming:extras}} />
        <Button action="Append" onClick={() => setRuns(runs => [...runs,{text:'\n<mark>plain</mark>',highlight:'green'}])} />
      </div>
    </>
  )
}
