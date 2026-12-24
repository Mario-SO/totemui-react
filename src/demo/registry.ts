export type CatalogStream = 'signal' | 'readout' | 'helper'
export type CatalogSpan = 1 | 2 | 'full'

export type CatalogChoice = Readonly<{
  axis: string
  values: readonly string[]
}>

export type CatalogEntry = Readonly<{
  exportName: string
  code: string
  stream: CatalogStream
  id: string
  name: string
  choices: readonly CatalogChoice[]
  span?: CatalogSpan
}>

const interaction: CatalogChoice = {
  axis: 'State',
  values: ['Default', 'Hover', 'Focus', 'Active', 'Disabled']
}

export const catalog: readonly CatalogEntry[] = [
  { exportName: 'Button', code: 'BTN', stream: 'signal', id: 'btn', name: 'Button', choices: [interaction] },
  { exportName: 'Switch', code: 'SWITCH', stream: 'signal', id: 'switch', name: 'Switch', choices: [
    { axis: 'Position', values: ['On', 'Off'] }, interaction
  ] },
  { exportName: 'Fader', code: 'FADER', stream: 'signal', id: 'fader', name: 'Fader', choices: [
    { axis: 'Orientation', values: ['Horizontal', 'Vertical'] }, interaction
  ], span: 'full' },
  { exportName: 'Encoder', code: 'ENC', stream: 'signal', id: 'enc', name: 'Encoder', choices: [interaction] },
  { exportName: 'XYPad', code: 'PAD', stream: 'signal', id: 'pad', name: 'XYPad', choices: [interaction] },
  { exportName: 'TextInput', code: 'INPUT', stream: 'signal', id: 'input', name: 'TextInput', choices: [interaction], span: 2 },
  { exportName: 'Selector', code: 'SEL', stream: 'signal', id: 'sel', name: 'Selector', choices: [
    { axis: 'Choice', values: ['A', 'B', 'C'] }, interaction
  ], span: 2 },
  { exportName: 'TriggerPad', code: 'TRIG', stream: 'signal', id: 'trig', name: 'TriggerPad', choices: [interaction] },
  { exportName: 'Stepper', code: 'STEP', stream: 'signal', id: 'step', name: 'Stepper', choices: [interaction] },
  { exportName: 'OptionRow', code: 'OPT', stream: 'signal', id: 'opt', name: 'OptionRow', choices: [
    { axis: 'Selection', values: ['Selected', 'Unselected'] }, interaction
  ] },
  { exportName: 'Scrubber', code: 'SCRUB', stream: 'signal', id: 'scrub', name: 'Scrubber', choices: [interaction] },
  { exportName: 'RangeSelector', code: 'RANGE', stream: 'signal', id: 'range', name: 'RangeSelector', choices: [interaction] },
  { exportName: 'Transport', code: 'TRANS', stream: 'signal', id: 'trans', name: 'Transport', choices: [
    { axis: 'Playback', values: ['Paused', 'Playing', 'Stopped'] }, interaction
  ] },
  { exportName: 'StepGrid', code: 'STEPS', stream: 'signal', id: 'steps', name: 'StepGrid', choices: [interaction], span: 2 },
  { exportName: 'WheelSelector', code: 'WSEL', stream: 'signal', id: 'wsel', name: 'WheelSelector', choices: [interaction], span: 2 },
  { exportName: 'Dropdown', code: 'DROP', stream: 'signal', id: 'drop', name: 'Dropdown', choices: [interaction] },
  { exportName: 'Tabs', code: 'TABS', stream: 'signal', id: 'tabs', name: 'Tabs', choices: [interaction], span: 2 },
  { exportName: 'Tree', code: 'TREE', stream: 'signal', id: 'tree', name: 'Tree', choices: [interaction] },
  { exportName: 'Envelope', code: 'ENV', stream: 'signal', id: 'env', name: 'Envelope', choices: [interaction] },
  { exportName: 'CommandMenu', code: 'CMD', stream: 'signal', id: 'cmd', name: 'CommandMenu', choices: [interaction], span: 2 },
  { exportName: 'Piano', code: 'PIANO', stream: 'signal', id: 'piano', name: 'Piano', choices: [interaction], span: 2 },
  { exportName: 'Label', code: 'LABEL', stream: 'readout', id: 'label', name: 'Label', choices: [
    { axis: 'Tone', values: ['Paper', 'Muted', 'Blue', 'Green', 'Red', 'Pink'] }
  ] },
  { exportName: 'Binding', code: 'BIND', stream: 'readout', id: 'bind', name: 'Binding', choices: [
    { axis: 'Input', values: ['Key', 'Chord', 'Gamepad', 'MIDI'] },
    { axis: 'Face', values: ['Blue', 'Green', 'Red', 'Pink'] }
  ] },
  { exportName: 'Value', code: 'VALUE', stream: 'readout', id: 'value', name: 'Value', choices: [
    { axis: 'Style', values: ['Inverse', 'Plain', 'Accent'] }
  ] },
  { exportName: 'Time', code: 'TIME', stream: 'readout', id: 'time', name: 'Time', choices: [
    { axis: 'Format', values: ['Clock', 'Relative', 'Elapsed', 'Remaining'] }
  ] },
  { exportName: 'StateLamp', code: 'LAMP', stream: 'readout', id: 'lamp', name: 'StateLamp', choices: [
    { axis: 'State', values: ['On', 'Off', 'Selected', 'Pending'] }
  ] },
  { exportName: 'Scale', code: 'SCALE', stream: 'readout', id: 'scale', name: 'Scale', choices: [
    { axis: 'Layout', values: ['Horizontal', 'Vertical'] }
  ] },
  { exportName: 'Grid', code: 'GRID', stream: 'readout', id: 'grid', name: 'Grid', choices: [
    { axis: 'System', values: ['Cartesian', 'Polar'] },
    { axis: 'Display', values: ['Grid', 'Coordinates', 'Both'] }
  ] },
  { exportName: 'Meter', code: 'METER', stream: 'readout', id: 'meter', name: 'Meter', choices: [
    { axis: 'Orientation', values: ['Horizontal', 'Vertical'] },
    { axis: 'Fill', values: ['Continuous', 'Segmented'] }
  ] },
  { exportName: 'Sparkline', code: 'SPARK', stream: 'readout', id: 'spark', name: 'Sparkline', choices: [
    { axis: 'Plot', values: ['Line', 'Stepped', 'Bars', 'Filled'] }
  ] },
  { exportName: 'MovementTrail', code: 'TRAIL', stream: 'readout', id: 'trail', name: 'MovementTrail', choices: [
    { axis: 'Path', values: ['Fading', 'Solid'] }
  ] },
  { exportName: 'Counter', code: 'COUNT', stream: 'readout', id: 'count', name: 'Counter', choices: [
    { axis: 'Layout', values: ['Inline', 'Stacked'] }
  ] },
  { exportName: 'Delta', code: 'DELTA', stream: 'readout', id: 'delta', name: 'Delta', choices: [
    { axis: 'Layout', values: ['Inline', 'Stacked'] }
  ] },
  { exportName: 'Panel', code: 'PANEL', stream: 'readout', id: 'panel', name: 'Panel', choices: [
    { axis: 'TitleStyle', values: ['Tab', 'Caption'] }
  ] },
  { exportName: 'Header', code: 'HEAD', stream: 'readout', id: 'head', name: 'Header', choices: [
    { axis: 'Style', values: ['Inverse', 'Plain'] }
  ], span: 2 },
  { exportName: 'Status', code: 'STAT', stream: 'readout', id: 'stat', name: 'Status', choices: [
    { axis: 'Values', values: ['Inverse', 'Plain', 'Accent'] }
  ] },
  { exportName: 'Chip', code: 'CHIP', stream: 'readout', id: 'chip', name: 'Chip', choices: [
    { axis: 'Style', values: ['Inverse', 'Plain', 'Accent'] }
  ] },
  { exportName: 'FrequencyTag', code: 'FTAG', stream: 'readout', id: 'ftag', name: 'FrequencyTag', choices: [
    { axis: 'State', values: ['Selected', 'Idle', 'Live'] }
  ] },
  { exportName: 'Marker', code: 'MARK', stream: 'readout', id: 'mark', name: 'Marker', choices: [
    { axis: 'Shape', values: ['Square', 'Tick', 'Dot', 'Diamond', 'Cross', 'Chevron', 'Plus', 'Rise', 'Outline', 'Bar', 'Peak', 'Cap'] }
  ] },
  { exportName: 'EventLanes', code: 'LANE', stream: 'readout', id: 'lane', name: 'EventLanes', choices: [
    { axis: 'Density', values: ['Full', 'Sparse'] }
  ] },
  { exportName: 'Playhead', code: 'PLAY', stream: 'readout', id: 'play', name: 'Playhead', choices: [
    { axis: 'Style', values: ['Checker', 'Solid', 'Overlay'] }
  ] },
  { exportName: 'TimeAxis', code: 'AXIS', stream: 'readout', id: 'axis', name: 'TimeAxis', choices: [
    { axis: 'Ticks', values: ['None', 'Major'] }
  ] },
  { exportName: 'Callout', code: 'CALL', stream: 'readout', id: 'call', name: 'Callout', choices: [
    { axis: 'Accent', values: ['Neutral', 'Signal', 'Secondary'] }
  ] },
  { exportName: 'Live', code: 'LIVE', stream: 'readout', id: 'live', name: 'Live', choices: [
    { axis: 'State', values: ['Live', 'Held', 'Offline'] }
  ] },
  { exportName: 'WheelSlot', code: 'WSLOT', stream: 'readout', id: 'wslot', name: 'WheelSlot', choices: [
    { axis: 'State', values: ['Selected', 'Idle'] },
    { axis: 'Edge', values: ['Square', 'Notched'] }
  ] },
  { exportName: 'IdeaWheel', code: 'WHEEL', stream: 'readout', id: 'wheel', name: 'IdeaWheel', choices: [
    { axis: 'Selection', values: ['Fork', 'Expand', 'Reframe', 'Branch', 'Hold', 'Cut', 'Cite', 'Synth'] }
  ] },
  { exportName: 'FaceKeys', code: 'FACE', stream: 'readout', id: 'face', name: 'FaceKeys', choices: [
    { axis: 'Style', values: ['Legend', 'Keys', 'Inline'] }
  ], span: 2 },
  { exportName: 'Scope', code: 'SCOPE', stream: 'readout', id: 'scope', name: 'Scope', choices: [
    { axis: 'Sweep', values: ['Scanning', 'Still'] }
  ] },
  { exportName: 'Globe', code: 'GLOBE', stream: 'readout', id: 'globe', name: 'Globe', choices: [
    { axis: 'Projection', values: ['Globe', 'Flat'] }
  ], span: 2 },
  { exportName: 'DataTag', code: 'DTAG', stream: 'readout', id: 'dtag', name: 'DataTag', choices: [
    { axis: 'State', values: ['Selected', 'Idle', 'Pinned'] }
  ] },
  { exportName: 'Blip', code: 'BLIP', stream: 'readout', id: 'blip', name: 'Blip', choices: [
    { axis: 'Kind', values: ['Tick', 'Chevron', 'Cross', 'Plus', 'Dot', 'Diamond'] }
  ] },
  { exportName: 'Controls', code: 'CTRL', stream: 'readout', id: 'ctrl', name: 'Controls', choices: [
    { axis: 'Layout', values: ['Panel', 'Inline'] }
  ], span: 'full' },
  { exportName: 'ChatOutput', code: 'CHAT', stream: 'readout', id: 'chat', name: 'ChatOutput', choices: [
    { axis: 'Highlight', values: ['Marker', 'Ink', 'Off'] },
    { axis: 'Size', values: ['Reading', 'Compact'] }
  ], span: 'full' },
  { exportName: 'Spectrum', code: 'SPEC', stream: 'readout', id: 'spec', name: 'Spectrum', choices: [
    { axis: 'Curve', values: ['Linear', 'Log'] }
  ] },
  { exportName: 'Log', code: 'LOG', stream: 'readout', id: 'log', name: 'Log', choices: [
    { axis: 'Detail', values: ['Full', 'Bare'] }
  ], span: 2 },
  { exportName: 'Table', code: 'TABLE', stream: 'readout', id: 'table', name: 'Table', choices: [
    { axis: 'Rows', values: ['Selectable', 'Static'] }
  ], span: 2 },
  { exportName: 'Chart', code: 'CHART', stream: 'readout', id: 'chart', name: 'Chart', choices: [
    { axis: 'Plot', values: ['Line', 'Stepped', 'Filled'] }
  ], span: 2 },
  { exportName: 'Waveform', code: 'WAVE', stream: 'readout', id: 'wave', name: 'Waveform', choices: [
    { axis: 'Range', values: ['Whole', 'Selected'] }
  ], span: 2 },
  { exportName: 'Heatmap', code: 'HEAT', stream: 'readout', id: 'heat', name: 'Heatmap', choices: [
    { axis: 'Tone', values: ['Blue', 'Green', 'Red', 'Pink'] }
  ], span: 2 },
  { exportName: 'Alert', code: 'ALERT', stream: 'readout', id: 'alert', name: 'Alert', choices: [
    { axis: 'Level', values: ['Info', 'Good', 'Warn', 'Error'] }
  ], span: 2 },
  { exportName: 'Dialog', code: 'DLG', stream: 'readout', id: 'dlg', name: 'Dialog', choices: [
    { axis: 'Tone', values: ['Neutral', 'Danger'] }
  ] }
]

export const helpers: readonly CatalogEntry[] = [
  { exportName: 'ParallaxContext', code: 'PCTX', stream: 'helper', id: 'pctx', name: 'ParallaxContext', choices: [
    { axis: 'Input', values: ['Pointer', 'Manual'] },
    { axis: 'Motion', values: ['On', 'Off'] }
  ], span: 2 },
  { exportName: 'Layer', code: 'LAYER', stream: 'helper', id: 'layer', name: 'Layer', choices: [
    { axis: 'Depth', values: ['Back', 'Flat', 'Front'] },
    { axis: 'Role', values: ['Decorative', 'Interactive'] }
  ], span: 2 },
  { exportName: 'useBindings', code: 'KEYS', stream: 'helper', id: 'keys', name: 'useBindings', choices: [
    { axis: 'Target', values: ['Page', 'Field'] }
  ], span: 2 }
]

export const signals = catalog.filter(entry => entry.stream === 'signal')
export const readouts = catalog.filter(entry => entry.stream === 'readout')
export const entriesById = new Map([...catalog, ...helpers].map(entry => [entry.id, entry]))

export function entryHref(id: string) {
  return '#component/' + id
}

export function parseCatalogHash(hash: string): { view: 'catalog' | 'recipes' | 'parallax'; id: string; anchor?: string } {
  const raw = hash.replace(/^#/, '')
  if (!raw) return { view: 'catalog', id: catalog[0].id }
  if (raw === 'parallax') return { view: 'parallax', id: 'parallax' }
  if (raw === 'recipes' || raw === 'position' || raw === 'instrument') {
    return { view: 'recipes', id: 'recipes', anchor: raw === 'recipes' ? undefined : raw }
  }
  const id = raw.startsWith('component/') ? raw.slice('component/'.length) : raw
  if (entriesById.has(id)) return { view: 'catalog', id }
  return { view: 'catalog', id: catalog[0].id }
}

export function variantCount(entry: CatalogEntry) {
  return entry.choices.reduce((total, choice) => total * choice.values.length, 1)
}
