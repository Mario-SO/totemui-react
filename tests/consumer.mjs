import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'vite'
import react from '@vitejs/plugin-react'

const ui = join(import.meta.dirname, '..')
const root = mkdtempSync(join(ui, '.consumer-'))
const write = (file, text) => writeFileSync(join(root, file), text)
// Two documents carry a quickstart: README.md, and the copy of upstream's README on the landing page.
const read = file => readFileSync(join(ui, file), 'utf8')
const fences = (text, lang) => [...text.matchAll(new RegExp('^```' + lang + '\\n([\\s\\S]*?)\\n```$', 'gm'))].map(match => match[1])
const landing = read('src/demo/landing/readme.md')
const [readmeTheme, ...readmeExamples] = fences(read('README.md'), 'tsx')
let browser
try {
  // Use the actual tarball, with this checkout supplying the peer dependencies.
  const archive = execFileSync('npm', [
    'pack', '--offline', '--cache', join(root, 'cache'), '--loglevel=error', '--ignore-scripts', '--pack-destination', root
  ], { cwd: ui, encoding: 'utf8' }).trim()
  const pkg = join(root, 'node_modules/totemui-react')
  mkdirSync(pkg, { recursive: true })
  execFileSync('tar', ['-xf', join(root, archive), '--strip-components=1', '-C', pkg])
  write('package.json', '{"type":"module"}')
  write('tsconfig.json', JSON.stringify({
    compilerOptions: { strict: true, moduleResolution: 'bundler', module: 'esnext', target: 'es2022', jsx: 'react-jsx',
      lib: ['es2022', 'dom', 'dom.iterable'], types: ['vite/client'], skipLibCheck: true, noEmit: true },
    include: ['*.tsx']
  }))
  write('App.tsx', `import { useEffect, useState } from 'react'
import { Label, Marker, Scale, Value, Meter, Fader, Delta, StateLamp, Button, Switch, Selector, OptionRow } from 'totemui-react'
import { Binding, Counter, DataTag, Encoder, FaceKeys, Live, Sparkline, Stepper, Time, TriggerPad } from 'totemui-react'
import { Playhead, TimeAxis, EventLanes, ChatOutput, Scrubber, RangeSelector, Transport, TextInput, type Interval } from 'totemui-react'
import { Callout, Grid, MovementTrail, Panel, XYPad, type Point, type AxisRange } from 'totemui-react'
import { Chip, WheelSlot, Blip, Header, Status, Controls, FrequencyTag, IdeaWheel, Scope, type WheelItem, type ScopeBlip, type BlipKind } from 'totemui-react'
import { Dropdown, Log, Spectrum, StepGrid, Table, WheelSelector, useBindings, type StepPattern } from 'totemui-react'
import { Alert, Chart, CommandMenu, Dialog, Envelope, Globe, Heatmap, Piano, Tabs, Tree, Waveform, countries, type Command, type GlobeBlip, type TreeNode } from 'totemui-react'
import 'totemui-react/theme.css'
const axis: AxisRange = { min: -16, max: 16 }
const items: WheelItem[] = ['N','NE','E','SE','S','SW','W','NW'].map(id => ({id,label:id}))
const kind: BlipKind = 'cross'
export default function App() {
  const [gain, setGain] = useState(70)
  const [active, setActive] = useState(true)
  const [include, setInclude] = useState(false)
  const [source, setSource] = useState('in')
  const [hits, setHits] = useState(0)
  const [position, setPosition] = useState(12)
  const [range, setRange] = useState<Interval>([3,24])
  const [input, setInput] = useState('Test')
  const [point, setPoint] = useState<Point>({ x: 12, y: 5 })
  const [steps, setSteps] = useState<StepPattern>([[true, false]])
  useBindings({ 'Mod+K': () => setGain(0) })
  useEffect(() => { document.documentElement.dataset.hydrated = '' }, [])
  return <>
<Label text="Gain" />
<Marker shape="diamond" />
<Scale />
<Value value={gain} />
<Meter value={gain} />
<Fader label="Gain" value={gain} onValueChange={setGain} om={{delta:{baseline:50},history:{samples:[50,gain]}}} />
<Delta baseline={50} current={gain} om={{ current:true }} />
<StateLamp state={active ? 'on' : 'off'} />
<Button action="Clear" onClick={() => setGain(0)} />
<Switch label="Listen" checked={active} onCheckedChange={setActive} om={{ label:true, state:true }} />
<OptionRow name="Include" selected={include} onSelectedChange={setInclude} />
<Selector label="Source" value={source} onValueChange={setSource} options={[{id:'in',label:'Input'},{id:'out',label:'Output'}]}
  option={(item, selected) => <><Marker shape={selected ? 'diamond' : 'square'} />{item.label}</>} />
<Binding input="gamepad" keys={['Triangle']} face="green" />
<Counter current={hits} total={10} om={{remaining:true}} />
<DataTag title="GAIN" value={gain} />
<Encoder label="Encoder" value={gain} onValueChange={setGain} />
<FaceKeys keys={[{key:'K', action:'HIT', face:'green'}]} />
<Live state={active ? 'live' : 'offline'} />
<Sparkline samples={[50,gain]} plot="filled" />
<Stepper label="Step" value={gain} onValueChange={setGain} />
<Time format="clock" value={new Date(0)} />
<TriggerPad action="Hit" onHit={() => setHits(n => n + 1)} om={{pressure:0, hold:0, repeat:4}} />
<Playhead treatment="checker" om={false} />
<TimeAxis elapsed={position} span={30} />
<EventLanes tracks={[{id:'note',label:'ON',events:[{time:3,shape:'tick'}]}]}
  window={[0,30]} om={{playhead:{at:position}}} />
<Scrubber label="Seek" value={position} onValueChange={setPosition} duration={30} om={{bufferedRange:range}} />
<RangeSelector label="Loop" max={30} value={range} onValueChange={setRange} minSpan={1} om={{endpoints:true}} />
<Transport label="Player" playback="paused" position={position} duration={30} onCommand={cmd => {
  if (cmd === 'stop') setPosition(0)
}} />
<TextInput label="Message" value={input} onValueChange={setInput} om={{tokenCount:{current:0,total:100}}} />
<ChatOutput runs={[{text:input, highlight:'blue'}]} om={{header:'TOTEMui',time:position}} />
<XYPad label="Pan" xRange={axis} yRange={axis} value={point} onValueChange={setPoint} om={{grid:true, coordinates:true}} />
<MovementTrail points={[{x:0,y:5},point]} xRange={axis} yRange={axis} />
<Panel title="SCOPE"><Grid system="polar" display="both" point={point} om={{point:true}} /></Panel>
<Callout lines={['PAN', String(point.x)]} accent="signal" />
<Chip label="LEVEL" value={gain} />
<WheelSlot label="N" om={{pinned:include}} />
<Blip kind={kind} />
<Header title="TOTEMUI" om={{status:input,readouts:{simulation:15,motion:14}}} />
<Status items={[{label:'OUTPUT',value:gain}]} om={{footer:{rate:0,depth:0}}} />
<Controls palette="GLACIER" motion="15 FPS" variants="PX 5" layout="inline" />
<FrequencyTag frequency="130.00" state="live" />
<IdeaWheel items={items} selection={include ? 'E' : 'N'} />
<Scope blips={[{id:'A',point,kind,tag:input} satisfies ScopeBlip]} om={{tags:true}} angle={90} />
<StepGrid label="Steps" tracks={[{id:'k',label:'KCK'}]} value={steps} onValueChange={setSteps} />
<WheelSelector label="Heading" items={items} value="N" name="heading" />
<Dropdown label="Rate" options={[{id:'48',label:'48K'}]} value="48" />
<Spectrum samples={[1,40,3]} range={[20,20000]} curve="log" om={{axis:true}} />
<Log label="Events" entries={[{id:1,time:2,text:'START',level:'good'}]} />
<Table label="Tracks" columns={[{id:'n',label:'NAME'}]} rows={[{id:'a',cells:{n:'A'}}]} />
<Tabs label="Views" tabs={[{id:'a',label:'A'}]} value="a">{input}</Tabs>
<Tree label="Files" nodes={[{id:'a',label:'A',children:[]}] satisfies TreeNode[]} />
<CommandMenu label="Run" commands={[{id:'a',label:'GO',keys:['G']}] satisfies Command[]} onSelect={setInput} />
<Piano label="Keys" active={[60]} onNoteOn={(note, { velocity }) => setHits(note * velocity)} />
<Envelope label="Amp" value={{attack:.1,decay:.2,sustain:.5,release:.3}} />
<Chart label="Load" series={[{id:'a',label:'A',samples:[1,2,3]}]} om={{scale:true,axis:{ticks:[0,2]},threshold:80}} />
<Waveform samples={new Float32Array(64)} duration={4} position={1} />
<Heatmap label="Hits" rows={[{id:'a',label:'A',values:[1,NaN]}]} columns={['1','2']} />
<Globe region={countries[0].id} blips={[{id:'mad',lat:40.4,lon:-3.7,tag:'MAD'} satisfies GlobeBlip]} routes={[{from:'mad',to:{lat:0,lon:0}}]} drag om={{dial:true,tags:true,coordinates:true}} />
<Alert title="READY" level="good" onDismiss={() => {}} />
<Dialog title="SURE" open={false} onOpenChange={setInclude}>Body</Dialog>
<span id="sample">{position}/{range.join('/')}</span>
<output>{gain}/{source}/{String(active)}/{String(include)}</output>
</>
}`)
  write('Invalid.tsx', `import { useState } from 'react'
import { Fader, Meter, type FaderOM, Switch, StateLamp, Selector, OptionRow, Delta, Binding, Time, Counter, Encoder, TriggerPad, Playhead, TimeAxis, EventLanes, ChatOutput, Scrubber, RangeSelector, Transport, TextInput, Callout, Grid, MovementTrail, Panel, XYPad, Chip, WheelSlot, Blip, Header, Status, Controls, FrequencyTag, IdeaWheel, Scope, StepGrid, WheelSelector, Dropdown, Spectrum, Log, Table, Alert, Chart, CommandMenu, Dialog, Envelope, Heatmap, Piano, Tabs, Tree, Waveform } from 'totemui-react'
const reused = { value: 22, om: { unit: '%' } }
export default function Invalid() {
  const [options, setOptions] = useState<FaderOM>({}); return <>
<Fader label="Gain" value={70} om={options} onOmChange={setOptions} />
<Meter />
<Fader label="Gain" value={70} om={{ value: reused }} />
<Fader label="Gain" value={70} om={{delta:{current:80,baseline:12}}} />
<Switch label="Monitor" checked om={{state:{state:'off'}}} />
<StateLamp state="stale" />
<Selector label="Source" value="in" options={[{id:'in'}]} />
<OptionRow name="Show" selected="true" />
<Delta baseline={1} current={2} om={{current:{value:3}}} />
<Time format="clock" value={12} />
<Binding input="chord" keys="K" />
<Fader label="Gain" value={70} om={{history:true}} />
<Counter current={70} total={100} om={{remaining:{value:4}}} />
<Encoder label="Mix" value={2} om={{value:{value:100}}} />
<TriggerPad action="Tap" om={{pressure:true}} />
<Playhead treatment="dashed" />
<TimeAxis elapsed={1} span={60} om={{clock:2}} />
<EventLanes tracks={[]} window={[0,10]} om={{playhead:true}} />
<ChatOutput runs={[{text:'no',highlight:'purple'}]} />
<Scrubber label="Sample" duration={60} value={24} om={{scale:{max:44}}} />
<RangeSelector label="Loop" value={[0,1,2]} />
<Transport label="Sample" playback="playing" duration={60} position={24} />
<TextInput label="Message" value="hello" om={{budget:true}} />
<Grid display="both" />
<MovementTrail points={[{x:12}]} />
<Panel title="X" titleStyle="label" />
<Callout lines={['single']} />
<XYPad label="Point" value={{x:0,y:0}} om={{coordinates:{point:{x:1,y:1}}}} />
<Chip label="X" value={true} />
<WheelSlot label="RUN" state="pinned" />
<Blip kind="bar" />
<Header title="TOTEMUI" om={{ readouts:true }} />
<Status items={[{label:'Gain'}]} />
<Controls palette="GLACIER" variants="PX 5" />
<FrequencyTag frequency={134.95} />
<IdeaWheel items={[]} selection={2} />
<Scope blips={[{kind:'tick',id:'1'}]} />
<StepGrid label="Steps" tracks={[]} value={[1]} />
<WheelSelector label="Way" items={[]} value={2} />
<Dropdown label="Rate" value="a" />
<Spectrum samples={[1]} curve="cubic" />
<Log label="Events" entries={[{id:1}]} />
<Table label="Tracks" columns={[{id:'a'}]} rows={[]} />
<Tabs label="Views" tabs={[{id:'a'}]} value="a" />
<Tree label="Files" nodes={[{id:'a'}]} />
<CommandMenu label="Run" />
<Piano label="Keys" from="C4" />
<Envelope label="Amp" value={{attack:.1}} />
<Chart label="Load" series={[{id:'a',label:'A',samples:[1]}]} om={{scale:{length:4}}} />
<Waveform samples="loud" />
<Heatmap label="Hits" rows={[]} columns={[1]} />
<Alert title="READY" level="fatal" />
<Dialog title="SURE" />
<Globe blips={[{id:'mad',lat:40.4}]} />
</>
}`)
  // The templates page offers these files to copy, so they must compile outside this repo.
  for (const file of ['Monitor.tsx', 'Synth.tsx', 'Agent.tsx', 'Launch.tsx', 'hooks.ts']) {
    write(file, readFileSync(join(ui, 'src/demo/templates', file), 'utf8'))
  }
  write('Quickstart.tsx', fences(landing, 'tsx')[0])
  // Every README example must type-check as written.
  assert.ok(readmeExamples.length >= 1)
  readmeExamples.forEach((code, i) => write(`Readme${i}.tsx`, code))
  let diagnostics = ''
  try {
    execFileSync(join(ui, 'node_modules/.bin/tsc'), ['--pretty', 'false', '-p', './tsconfig.json'], { cwd: root })
  } catch (error) {
    diagnostics = error.stdout.toString()
  }
  // Continuation lines are indented, so this keeps one line per error.
  const errors = diagnostics.split('\n').filter(line => /^\S.*: error TS/.test(line))
  assert.equal(errors.length, 54, diagnostics)
  assert.ok(errors.every(error => error.startsWith('Invalid.tsx(')), diagnostics)
  const at = line => errors.find(error => error.startsWith(`Invalid.tsx(${line},`)) ?? ''
  assert.match(at(6), /onOmChange/, diagnostics)
  assert.match(at(7), /Property 'value' is missing/, diagnostics)
  assert.match(diagnostics, /^Invalid\.tsx\(8,(?:.*\n)+?.*property 'value' are incompatible/m)
  for (let line=9; line<=59; line++) {
    assert.ok(at(line), 'line ' + line + '\n' + diagnostics)
  }

  // Unbundled Node, as a server without a build step for its dependencies would load the package.
  write('plain.mjs', `import { createElement } from 'react'
    import { renderToString } from 'react-dom/server'
    import { Fader } from 'totemui-react'
    console.log(renderToString(createElement(Fader, { label: 'Gain', value: 70, om: { label: true, value: true } })))`)
  const plain = execFileSync(process.execPath, [join(root, 'plain.mjs')], { cwd: root, encoding: 'utf8' })
  assert.match(plain, /data-totem="Fader"/)
  assert.match(plain, /<input[^>]* value="70"/)

  // StrictMode and React's development build report mismatches and unsafe effects.
  write('server.tsx', `import { StrictMode } from 'react'
    import { renderToString } from 'react-dom/server'
    import App from './App'
    export const html = renderToString(<StrictMode><App /></StrictMode>)`)
  write('client.tsx', `import { StrictMode } from 'react'
    import { hydrateRoot } from 'react-dom/client'
    import App from './App'
    hydrateRoot(document.body, <StrictMode><App /></StrictMode>)`)
  for (const ssr of [true, false]) {
    const name = ssr ? 'server' : 'client'
    await build({
      root, configFile: false, plugins: [react()], logLevel: 'error',
      define: ssr ? {} : { 'process.env.NODE_ENV': '"development"' },
      build: {
        ssr, outDir: name, rollupOptions: {
          input: join(root, name + '.tsx'), output: { format: ssr ? 'es' : 'iife', entryFileNames: name + '.js' }
        }
      }
    })
  }
  const { html } = await import(join(root, 'server/server.js'))
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
  const page = await browser.newPage()
  const issues = []
  page.on('pageerror', error => issues.push(error.message))
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type())) issues.push(message.text())
  })
  await page.setContent(`<!doctype html><body>${html}</body>`)
  const families = ['Label', 'Marker', 'Scale', 'Value', 'Meter', 'Fader', 'Button', 'Switch', 'Selector',
    'OptionRow', 'StateLamp', 'Delta', 'Binding', 'Counter', 'DataTag', 'Encoder', 'FaceKeys', 'Live',
    'Sparkline', 'Stepper', 'Time', 'TriggerPad', 'Playhead', 'TimeAxis', 'EventLanes', 'ChatOutput',
    'TextInput', 'Scrubber', 'RangeSelector', 'Transport', 'Callout', 'Grid', 'MovementTrail', 'Panel', 'XYPad',
    'Chip', 'WheelSlot', 'Blip', 'Header', 'Status', 'Controls', 'FrequencyTag', 'IdeaWheel', 'Scope',
    'StepGrid', 'WheelSelector', 'Dropdown', 'Spectrum', 'Log', 'Table',
    'Tabs', 'Tree', 'CommandMenu', 'Piano', 'Envelope', 'Chart', 'Waveform', 'Heatmap', 'Alert', 'Dialog', 'Globe']
  for (const family of families) assert.ok(await page.locator(`[data-totem="${family}"]`).count(), family)
  const original = await page.getByRole('slider',{name:'Gain'}).elementHandle()
  const controls = await page.locator('input, button').elementHandles()
  await page.addScriptTag({ path: join(root, 'client/client.js') })
  await page.locator('html[data-hydrated]').waitFor()
  for (const control of controls) assert.ok(await control.evaluate(node => node.isConnected))
  await original.press('ArrowRight')
  await page.locator('body > [data-totem="Value"]', { hasText: '71' }).waitFor({ timeout: 2000 })
  assert.equal(await page.locator('[data-totem=Fader] [data-part=difference] [data-part=value]').textContent(), '+21')
  await page.getByRole('switch', {name:'Listen'}).press('Space')
  await page.getByRole('button', {name:'Include'}).press('Enter')
  await page.getByRole('radio', {name:'Input'}).press('ArrowRight')
  assert.equal(await page.locator('output').textContent(), '71/out/false/true')
  await page.getByRole('button', {name:'Clear'}).click()
  assert.equal(await page.locator('output').textContent(), '0/out/false/true')
  await page.getByRole('slider', {name:'Encoder'}).press('ArrowUp')
  await page.getByRole('button', {name:'Increase Step'}).click()
  assert.equal(await page.locator('output').textContent(), '2/out/false/true')
  await page.getByRole('button', {name:'Hit'}).press('Space')
  assert.equal(await page.locator('[data-part=remaining] [data-part=value]').textContent(), '9')
  await page.getByRole('slider',{name:'Seek'}).press('ArrowRight')
  await page.getByRole('slider',{name:'Loop start'}).press('ArrowLeft')
  assert.equal(await page.locator('#sample').textContent(),'13/2/24')
  await page.getByRole('button',{name:'Stop'}).click()
  assert.equal(await page.locator('#sample').textContent(),'0/2/24')
  await page.getByRole('textbox',{name:'Message'}).fill('Hydrated')
  assert.equal(await page.locator('[data-part=response]').textContent(),'Hydrated')
  await page.getByRole('slider',{name:'Pan X'}).press('ArrowLeft')
  assert.equal(await page.locator('[data-totem=Callout] [data-part=second]').textContent(), '11')
  assert.match(await page.locator('[data-totem=MovementTrail] svg').getAttribute('aria-label'), /latest X 11, Y 5/)
  assert.equal(await page.locator('[data-totem=Panel] [data-part=value]').first().textContent(), '12.08')
  assert.equal(await page.locator('[data-totem=Header] [data-part=status]').textContent(),'Hydrated')
  assert.equal(await page.locator('[data-totem=Scope] [data-part=tag]').textContent(),'Hydrated')
  assert.equal(await page.locator('[data-totem=Status] [data-part=value]').textContent(),'2')
  assert.equal(await page.locator('[data-totem=WheelSlot] [data-part=pinned]').count(),1)
  assert.equal(await page.locator('[data-totem=IdeaWheel]').first().getAttribute('data-selection'),'E')
  assert.deepEqual(issues, [])

  // Both quickstarts, verbatim, against the packed exports.
  assert.deepEqual(fences(landing, 'sh'), ['npm i totemui-react'])
  assert.equal(fences(read('README.md'), 'sh')[0], 'npm install totemui-react')
  const component = readmeExamples[0].match(/^export function (\w+)/m)[1]
  for (const [name, theme, imported] of [
    ['landing', fences(landing, 'js')[0], "import Quickstart from './Quickstart'"],
    ['readme', readmeTheme, `import { ${component} as Quickstart } from './Readme0'`]
  ]) {
    write(name + '-entry.tsx', `${theme}
import { createRoot } from 'react-dom/client'
${imported}
createRoot(document.body).render(<Quickstart />)`)
    await build({
      root, configFile: false, plugins: [react()], logLevel: 'error',
      build: { outDir: name, assetsInlineLimit: 0, cssCodeSplit: false, rollupOptions: {
        input: join(root, name + '-entry.tsx'),
        output: { format: 'iife', entryFileNames: 'quickstart.js', assetFileNames: '[name][extname]' }
      } }
    })
    const emitted = readdirSync(join(root, name))
    assert.ok(emitted.includes('DepartureMono-Regular.woff2'), emitted.join())
    const cssFile = emitted.find(file => file.endsWith('.css'))
    assert.ok(cssFile, emitted.join())
    const css = readFileSync(join(root, name, cssFile), 'utf8')
    assert.match(css, /@font-face\{font-family:Departure Mono/)
    assert.match(css, /--tt-font:/)
    const quick = await browser.newPage()
    const quickIssues = []
    quick.on('pageerror', error => quickIssues.push(error.message))
    await quick.setContent('<!doctype html><body></body>')
    await quick.addStyleTag({ content: css.replace(/url\([^)]*\)/g, 'none') })
    await quick.addScriptTag({ path: join(root, name, 'quickstart.js') })
    const gain = quick.getByRole('slider', { name: 'GAIN' })
    assert.equal(await gain.inputValue(), '70')
    await gain.press('ArrowRight')
    assert.equal(await gain.inputValue(), '71')
    assert.equal(await quick.locator('[data-totem=Meter]').count(), 1)
    assert.equal(await quick.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--tt-font').includes('Departure Mono')), true)
    assert.deepEqual(quickIssues, [])
    await quick.close()
  }
  console.log('Both quickstarts resolved totemui-react and totemui-react/theme.css from the tarball,',
    readmeExamples.length, 'README examples type-check')
  console.log('Packed consumer passed types, SSR, hydration and bindings for', families.length, 'families')
} finally {
  await browser?.close()
  rmSync(root, { recursive: true, force: true })
}
