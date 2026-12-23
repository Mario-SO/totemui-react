import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { Button, Label, Marker, Selector, Tabs, Value } from 'totemui-react'
import Code from '../landing/Code.js'
import './Templates.css'
import './layout.css'

const views = [{ id: 'preview', label: 'PREVIEW' }, { id: 'code', label: 'CODE' }]
type Source = { default: string }
type Template = { id: string; label: string; file: string; about: string; Preview: ComponentType; source: () => Promise<Source> }

export const templates: readonly Template[] = [
  { id: 'monitor', label: 'MONITOR', file: 'Monitor.tsx', about: 'Watch services, compare their history and act on one that misbehaves. Try ⌘K or Ctrl K.',
    Preview: lazy(() => import('./Monitor.js')), source: () => import('./Monitor.tsx?raw') },
  { id: 'synth', label: 'SYNTH', file: 'Synth.tsx', about: 'A playable synth with real sound. Use the mouse, the A to K keys or the sequencer.',
    Preview: lazy(() => import('./Synth.js')), source: () => import('./Synth.tsx?raw') },
  { id: 'agent', label: 'AGENT', file: 'Agent.tsx', about: 'Talk to a coding agent, follow each step and approve the risky one. The replies are scripted.',
    Preview: lazy(() => import('./Agent.js')), source: () => import('./Agent.tsx?raw') },
  { id: 'launch', label: 'LAUNCH', file: 'Launch.tsx', about: 'Poll the stations, run the count and follow the flight.',
    Preview: lazy(() => import('./Launch.js')), source: () => import('./Launch.tsx?raw') }
]
const shared: Record<string, () => Promise<Source>> = {
  'hooks.ts': () => import('./hooks.ts?raw'), 'layout.css': () => import('./layout.css?raw')
}

function readHash() {
  const id = location.hash.split('/')[1]
  return templates.some(template => template.id === id) ? id : templates[0].id
}

function SourceView({ template }: { template: Template }) {
  const [file, setFile] = useState(template.file)
  const [loaded, setLoaded] = useState<{ file: string; code: string }>()
  const [copied, setCopied] = useState<string>()
  const code = loaded?.file === file ? loaded.code : undefined

  useEffect(() => {
    let current = true
    const load = shared[file] ?? template.source
    void load().then(source => { if (current) setLoaded({ file, code: source.default }) })
    return () => { current = false }
  }, [file, template])

  return (
    <Tabs className="demo-Templates files" label="Files" value={file} onValueChange={setFile}
      tabs={[template.file, ...Object.keys(shared)].map(id => ({ id, label: id }))}>
      <Button className="demo-Templates copy" action={copied === file ? 'COPIED' : 'COPY'} disabled={code === undefined}
        onClick={() => void navigator.clipboard.writeText(code!).then(() => setCopied(file), () => setCopied(undefined))} />
      {code !== undefined && <Code code={code.trimEnd()} lang={file.split('.').pop()} />}
    </Tabs>
  )
}

export default function Templates() {
  const [id, setId] = useState(readHash)
  const [view, setView] = useState('preview')
  const template = templates.find(item => item.id === id)!

  useEffect(() => {
    const read = () => { if (location.hash.startsWith('#template')) setId(readHash()) }
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  useEffect(() => { document.title = `${template.label} / TOTEMui templates` }, [template])

  return (
    <main className="demo-Templates">
      <header className="demo-Templates">
        <h1 className="demo-Templates"><a className="demo-Templates" href="#" aria-label="TOTEMui home"><Value value="TOTEMui" /></a></h1>
        <div className="demo-Templates marks" aria-hidden="true">
          <Marker shape="cross" tone="blue" /><Marker shape="rise" tone="green" /><Marker shape="diamond" tone="red" /><Marker shape="outline" />
        </div>
        <nav className="demo-Templates" aria-label="Site">
          <a className="demo-Templates" href="#catalog">CATALOG</a>
          <a className="demo-Templates" href="#recipes">RECIPES</a>
          <a className="demo-Templates" href="#templates" aria-current="page">TEMPLATES</a>
          <a className="demo-Templates" href="https://github.com/Mario-SO/totemui-react" rel="noopener">GITHUB</a>
        </nav>
      </header>
      <h2 className="demo-Templates"><Label text="TEMPLATES" tone="green" om={{ rule: true }} /></h2>
      <p className="demo-Templates">Complete screens to start from. Each one is a single file that imports only totemui-react, plus two small shared files.</p>
      <Tabs className="demo-Templates picker" label="Templates" tabs={templates} value={id}
        onValueChange={next => { setId(next); history.pushState(null, '', '#template/' + next) }}>
        <div className="demo-Templates about">
          <p className="demo-Templates">{template.about}</p>
          <Selector label="View" options={views} value={view} onValueChange={setView} />
        </div>
        {view === 'preview'
          ? <Suspense fallback={<p className="demo-Templates">LOADING</p>}><template.Preview key={id} /></Suspense>
          : <SourceView key={id} template={template} />}
      </Tabs>
    </main>
  )
}
