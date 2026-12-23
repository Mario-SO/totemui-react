import { useEffect, useRef, useState } from 'react'
import {
  Alert, Button, ChatOutput, Dropdown, Label, Log, Meter, OptionRow, Panel, Selector, StateLamp, Status, Tabs, TextInput, Tree,
  Value, type Face, type LogEntry, type TreeNode
} from 'totemui-react'
import { useTicker } from './hooks.js'

type Run = { text: string; highlight?: Face }
type Turn = { ask: string; reply: readonly Run[]; shown: number }
type Step = { text: string; file?: string }

const files: TreeNode[] = [
  { id: 'src', label: 'SRC', children: [
    { id: 'queue.ts', label: 'QUEUE.TS' }, { id: 'retry.ts', label: 'RETRY.TS' }, { id: 'worker.ts', label: 'WORKER.TS' }
  ] },
  { id: 'test', label: 'TEST', children: [{ id: 'retry.test.ts', label: 'RETRY.TEST.TS' }] },
  { id: 'readme.md', label: 'README.MD' }
]
const plan: Step[] = [
  { text: 'READ RETRY.TS', file: 'retry.ts' }, { text: 'READ RETRY.TEST.TS', file: 'retry.test.ts' },
  { text: 'EDIT RETRY.TS', file: 'retry.ts' }, { text: 'RUN 42 TESTS' }
]
const first: Turn = {
  ask: 'Why do failed jobs pile up overnight?', shown: Infinity,
  reply: [
    { text: 'Every job that fails is retried ' }, { text: 'at the same moment', highlight: 'red' }, { text: ', so the queue never drains.\n\nI can add ' },
    { text: 'exponential backoff with jitter', highlight: 'green' }, { text: ' in retry.ts. That spreads the load and keeps the order.' }
  ]
}
/** Stands in for your model. Swap `answer` for a streaming request. */
function answer(ask: string): readonly Run[] {
  return [
    { text: 'You asked: ' }, { text: ask, highlight: 'blue' },
    { text: '\n\nThis page has no model behind it, so here is a written reply. In your app, stream text into ' },
    { text: 'ChatOutput', highlight: 'pink' }, { text: ' and add each tool call to the ' }, { text: 'Log', highlight: 'pink' }, { text: '.' }
  ]
}
const lengthOf = (runs: readonly Run[]) => runs.reduce((sum, run) => sum + run.text.length, 0)
function cut(runs: readonly Run[], length: number) {
  return runs.flatMap(run => {
    const text = run.text.slice(0, Math.max(0, length))
    length -= run.text.length
    return text ? [{ ...run, text }] : []
  })
}

/** Talk to a coding agent, follow what it does and approve the risky step. */
export default function Agent() {
  const [turns, setTurns] = useState<readonly Turn[]>([first])
  const [draft, setDraft] = useState('')
  const [phase, setPhase] = useState<'waiting' | 'working' | 'done' | 'denied'>('waiting')
  const [progress, setProgress] = useState(0)
  const [file, setFile] = useState('retry.ts')
  const [expanded, setExpanded] = useState<readonly string[]>(['src', 'test'])
  const [view, setView] = useState('chat')
  const [mode, setMode] = useState('ask')
  const [model, setModel] = useState('large')
  const [entries, setEntries] = useState<LogEntry[]>([{ id: 0, source: 'TOOL', text: 'SEARCH "RETRY"' }, { id: 1, source: 'TOOL', text: '3 FILES FOUND', level: 'good' }])
  const list = useRef<HTMLDivElement>(null)

  const last = turns.at(-1)!
  const streaming = last.shown < lengthOf(last.reply)
  const step = Math.min(plan.length, Math.floor(progress))
  const context = Math.min(100, 38 + turns.length * 6 + step * 4)

  function write(text: string, level?: LogEntry['level']) {
    setEntries(list => [...list, { id: list.length, source: 'TOOL', text, level }])
  }
  useTicker(streaming, seconds => setTurns([...turns.slice(0, -1), { ...last, shown: last.shown + seconds * 90 }]))
  useTicker(phase === 'working', seconds => {
    const next = progress + seconds * .8
    if (Math.floor(next) > step) {
      write(plan[step].text, step === 3 ? 'good' : 'info')
      if (plan[step].file) setFile(plan[step].file)
      if (next >= plan.length) setPhase('done')
    }
    setProgress(next)
  })
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight }, [turns])

  function send() {
    const ask = draft.trim()
    if (!ask || streaming) return
    setDraft('')
    // Without motion the reply appears at once.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    setTurns([...turns, { ask, reply: answer(ask), shown: still ? Infinity : 0 }])
  }
  function approve() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      plan.forEach(({ text }) => write(text))
      setProgress(plan.length)
      setPhase('done')
    } else setPhase('working')
  }

  const edited = step >= 3
  const nodes = files.map(node => ({
    ...node, children: node.children?.map(child => child.id === 'retry.ts' && edited ? { ...child, tone: 'green' as const, note: '+9 −2' } : child)
  }))

  return (
    <section className="tpl" aria-label="Agent workspace">
      <header className="tpl-bar">
        <div className="tpl-row">
          <Value value="JOB-RUNNER" />
          <StateLamp state={phase === 'working' || streaming ? 'pending' : 'on'} om={{ word: false }} />
          <Label text={phase === 'working' ? 'WORKING' : streaming ? 'REPLYING' : phase === 'waiting' ? 'NEEDS YOU' : 'READY'} tone={phase === 'waiting' ? 'pink' : 'green'} />
        </div>
        <div className="tpl-row">
          <Dropdown label="Model" value={model} onValueChange={setModel} options={[{ id: 'large', label: 'LARGE' }, { id: 'fast', label: 'FAST' }]} />
          <Selector label="Mode" value={mode} onValueChange={setMode} options={[{ id: 'plan', label: 'PLAN' }, { id: 'ask', label: 'ASK' }, { id: 'auto', label: 'AUTO' }]} />
        </div>
      </header>
      <div className="tpl-grid agent-grid">
        <Panel className="tpl-panel" title="FILES">
          <Tree className="tpl-wide" label="Files" nodes={nodes} selected={file} onSelectedChange={setFile} expanded={expanded} onExpandedChange={setExpanded} />
        </Panel>

        <Panel className="tpl-panel" title="SESSION">
          <Tabs className="tpl-wide" label="Session" value={view} onValueChange={setView}
            tabs={[{ id: 'chat', label: 'CHAT' }, { id: 'plan', label: 'PLAN', count: plan.length - step }]}>
            {view === 'chat'
              ? <div ref={list} className="agent-turns" tabIndex={0} role="region" aria-label="Conversation">
                  {turns.map((turn, i) => {
                    const busy = turn === last && streaming
                    return (
                      <div key={i} className="tpl-stack">
                        <div className="agent-ask"><Label text="YOU" tone="pink" /><span>{turn.ask}</span></div>
                        <ChatOutput className="tpl-wide" size="compact" highlight="ink" runs={cut(turn.reply, turn.shown)} om={{ streaming: busy }} />
                      </div>
                    )
                  })}
                </div>
              : <div className="tpl-stack">
                  {plan.map(({ text }, i) => <OptionRow key={text} name={text} selected={i < step} disabled />)}
                </div>}
          </Tabs>
          {phase === 'waiting' &&
            <Alert className="tpl-wide" title="EDIT RETRY.TS AND RUN THE TESTS?" level="warn"
              action={<div className="tpl-row" style={{ gap: 0 }}><Button action="ALLOW" onClick={approve} /><Button action="DENY" onClick={() => { setPhase('denied'); write('EDIT DENIED', 'warn') }} /></div>}>
              4 steps, 1 file changed.
            </Alert>}
          {phase === 'done' && <Alert className="tpl-wide" title="42 TESTS PASSED" level="good" onDismiss={() => setPhase('denied')}>retry.ts now backs off with jitter.</Alert>}
          <form className="tpl-row" onSubmit={event => { event.preventDefault(); send() }}>
            <TextInput label="Message" placeholder="ASK FOR A CHANGE" value={draft} onValueChange={setDraft} />
            <Button action="SEND" type="submit" disabled={!draft.trim() || streaming} />
          </form>
        </Panel>

        <div className="tpl-stack">
          <Panel className="tpl-panel tpl-fill" title="BUDGET">
            <Label text={`CONTEXT ${context}%`} tone="muted" />
            <Meter aria-label="Context used" value={context} fill="segmented" length={190} om={{ scale: false, threshold: 90 }} />
            <Status items={[{ label: 'TURNS', value: turns.length }, { label: 'TOOL CALLS', value: entries.length }, { label: 'FILES', value: edited ? 1 : 0 }]} treatment="accent" />
          </Panel>
          <Panel className="tpl-panel tpl-fill" title="ACTIVITY">
            <Log className="tpl-wide" label="Activity" entries={entries} lines={9} om={{ source: false }} />
          </Panel>
        </div>
      </div>
    </section>
  )
}
