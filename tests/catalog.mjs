import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const indexSource = readFileSync(new URL('../src/lib/index.ts', import.meta.url), 'utf8')
const sets = JSON.parse(readFileSync(new URL('./variants.json', import.meta.url)))

export const publicExports = [...indexSource.matchAll(/export \{ default as (\w+) \}/g)].map(match => match[1])

export const signalExports = [
  'Button', 'Switch', 'Fader', 'Encoder', 'XYPad', 'TextInput', 'Selector',
  'TriggerPad', 'Stepper', 'OptionRow', 'Scrubber', 'RangeSelector', 'Transport',
  'StepGrid', 'WheelSelector', 'Dropdown', 'Tabs', 'Tree', 'Envelope', 'CommandMenu', 'Piano'
]
const readoutExports = publicExports.filter(name => !signalExports.includes(name))
const helperExports = ['ParallaxContext', 'Layer', 'useBindings']
const helperIds = { ParallaxContext: 'pctx', Layer: 'layer', useBindings: 'keys' }

export const familyIds = {
  Button: 'btn', Switch: 'switch', Fader: 'fader', Encoder: 'enc', XYPad: 'pad', TextInput: 'input',
  Selector: 'sel', TriggerPad: 'trig', Stepper: 'step', OptionRow: 'opt', Scrubber: 'scrub',
  RangeSelector: 'range', Transport: 'trans', Label: 'label', Binding: 'bind', Value: 'value',
  Time: 'time', StateLamp: 'lamp', Scale: 'scale', Grid: 'grid', Meter: 'meter', Sparkline: 'spark',
  MovementTrail: 'trail', Counter: 'count', Delta: 'delta', Panel: 'panel', Header: 'head',
  Status: 'stat', Chip: 'chip', FrequencyTag: 'ftag', Marker: 'mark', EventLanes: 'lane',
  Playhead: 'play', TimeAxis: 'axis', Callout: 'call', Live: 'live', WheelSlot: 'wslot',
  IdeaWheel: 'wheel', FaceKeys: 'face', Scope: 'scope', DataTag: 'dtag', Blip: 'blip',
  Controls: 'ctrl', ChatOutput: 'chat',
  StepGrid: 'steps', WheelSelector: 'wsel', Dropdown: 'drop', Spectrum: 'spec', Log: 'log', Table: 'table',
  Tabs: 'tabs', Tree: 'tree', CommandMenu: 'cmd', Piano: 'piano', Envelope: 'env',
  Chart: 'chart', Waveform: 'wave', Heatmap: 'heat', Globe: 'globe', Alert: 'alert', Dialog: 'dlg'
}

export function parseVariant(variant) {
  return Object.fromEntries(variant.split(', ').map(part => part.split('=')))
}

export function assertCatalogIndex(ids, exports = publicExports) {
  const unique = new Set(ids)
  assert.equal(ids.length, 61, 'catalog index must list 61 component entries')
  assert.equal(unique.size, 61, 'catalog entry IDs must be unique')
  assert.equal(exports.length, 61)
  assert.deepEqual([...unique].sort(), Object.values(familyIds).sort())
  assert.ok(ids.includes('opt'), 'OPT needs its own index entry even if OptionRow renders inside Fader')
  assert.ok(!ids.includes('recipes'))
  assert.ok(!ids.includes('pctx'))
  assert.ok(!ids.includes('layer'))
  assert.equal(signalExports.length, 21)
  assert.equal(readoutExports.length, 40)
}

export function assertHelperIndex(ids) {
  const unique = new Set(ids)
  assert.equal(ids.length, 3, 'catalog index must list 3 helper entries')
  assert.equal(unique.size, 3, 'helper entry IDs must be unique')
  assert.deepEqual([...unique].sort(), Object.values(helperIds).sort())
}

export function manifestPairs() {
  return Object.entries(sets).flatMap(([family, variants]) =>
    variants.map(variant => ({ family, variant, axes: parseVariant(variant) }))
  )
}

function specimen(page, family) {
  return page.locator(`[data-catalog-specimen="${family}"]`)
}

export function liveTarget(section, family) {
  const targets = {
    Button: section.getByRole('button', { name: 'TRIGGER' }),
    Switch: section.getByRole('switch', { name: 'MONITOR' }),
    Fader: section.getByRole('slider', { name: 'GAIN' }),
    Encoder: section.getByRole('slider', { name: 'MIX' }),
    XYPad: section.getByRole('slider', { name: 'Position X PAN' }),
    TextInput: section.getByRole('textbox', { name: 'Message' }),
    Selector: section.getByRole('radiogroup', { name: 'SOURCE' }).getByRole('radio').first(),
    TriggerPad: section.getByRole('button', { name: 'HIT' }),
    Stepper: section.getByRole('button', { name: 'Increase STEP' }),
    OptionRow: section.getByRole('button', { name: 'KICK 03' }),
    Scrubber: section.getByRole('slider', { name: 'SEEK' }),
    RangeSelector: section.locator('[data-totem="RangeSelector"] [data-part="control"]'),
    StepGrid: section.getByRole('button', { name: 'KICK step 2', exact: true }),
    WheelSelector: section.getByRole('slider', { name: 'Direction' }),
    Dropdown: section.getByRole('combobox', { name: 'RATE' }),
    Tabs: section.getByRole('tab', { name: 'LEVELS' }),
    Tree: section.getByRole('treeitem', { name: 'KICK' }),
    CommandMenu: section.getByRole('combobox', { name: 'Commands' }),
    Piano: section.getByRole('button', { name: 'C4', exact: true }),
    Envelope: section.getByRole('slider', { name: 'Amp attack' }),
    Transport: section.getByRole('button', { name: 'Play' }).or(section.getByRole('button', { name: 'Pause' }))
  }
  return targets[family]
}

async function sectionInView(page, id) {
  await page.waitForFunction(target => {
    const node = document.getElementById('component-' + target)
    if (!node) return false
    const box = node.getBoundingClientRect()
    return box.top < innerHeight && box.bottom > 0
  }, id)
}

async function openEntry(page, id) {
  await page.locator(`[data-catalog-entry="${id}"]`).click()
  const exportName = Object.entries(familyIds).find(([, value]) => value === id)?.[0]
  const section = specimen(page, exportName)
  await section.waitFor()
  await page.waitForFunction(target => location.hash === '#component/' + target || location.hash === '#' + target, id)
  assert.equal(await page.locator(`[data-catalog-entry="${id}"]`).getAttribute('aria-current'), 'page')
  await sectionInView(page, id)
  assert.ok(await section.locator(`[data-totem="${exportName}"]`).count(), exportName + ' specimen')
  return section
}

async function choose(section, axis, value) {
  const group = section.locator(`[data-catalog-axis="${axis}"]`).getByRole('radiogroup', { name: axis })
  await group.getByRole('radio', { name: value, exact: true }).click()
}

async function setDisabled(section, disabled) {
  const control = section.getByRole('switch', { name: 'DISABLED' })
  if (await control.count() === 0) return
  if ((await control.getAttribute('aria-checked')) !== String(disabled)) await control.click()
}

async function applySignalState(page, section, family, state) {
  const live = liveTarget(section, family)
  await page.mouse.up().catch(() => {})
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur())
  if (state === 'Disabled') {
    await setDisabled(section, true)
    const disabled = await live.evaluate(node => node.disabled === true || node.getAttribute('aria-disabled') === 'true' || node.closest('[aria-disabled="true"], [disabled]'))
    assert.ok(disabled || await section.locator('[disabled], [aria-disabled="true"]').count(), family + ' disabled')
    return
  }
  await setDisabled(section, false)
  if (state === 'Hover') {
    await live.hover({ force: true })
    assert.ok(await live.evaluate(node => node.matches(':hover') || node.parentElement?.matches(':hover') || node.querySelector(':hover')), family + ' hover')
  } else if (state === 'Focus') {
    const focusable = family === 'RangeSelector' ? section.getByRole('slider', { name: 'LOOP start' }) : live
    await focusable.focus()
    assert.ok(await section.evaluate(node => node.contains(document.activeElement)), family + ' focus')
  } else if (state === 'Active') {
    await live.scrollIntoViewIfNeeded()
    const box = await live.boundingBox()
    await page.mouse.move(box.x + Math.min(12, box.width / 2), box.y + box.height / 2)
    await page.mouse.down()
    assert.ok(await live.evaluate(node => node.matches(':active') || node.parentElement?.matches(':active') || !!node.closest('.tt--active, [data-active="true"]') || !!node.querySelector(':active, .active, [data-active="true"]')), family + ' active')
    await page.mouse.up()
  }
}

async function assertReadout(section, family, axes) {
  const root = section.locator(`[data-totem="${family}"]`).first()
  if (family === 'Label') {
    assert.match(await root.locator('.tt--label').getAttribute('style'), new RegExp(axes.Tone.toLowerCase()))
  } else if (family === 'Binding') {
    assert.equal(await root.getAttribute('data-input'), axes.Input === 'MIDI' ? 'midi' : axes.Input.toLowerCase())
    assert.equal(await root.getAttribute('data-face'), axes.Face.toLowerCase())
  } else if (family === 'Value' || family === 'Chip') {
    assert.equal(await section.locator('[data-treatment]').first().getAttribute('data-treatment'), axes.Style.toLowerCase())
  } else if (family === 'Time') {
    assert.equal(await root.getAttribute('data-format'), axes.Format.toLowerCase())
  } else if (family === 'StateLamp' || family === 'Live' || family === 'FrequencyTag' || family === 'DataTag') {
    assert.equal(await section.locator('[data-state]').first().getAttribute('data-state'), axes.State.toLowerCase())
  } else if (family === 'Scale') {
    assert.equal(await root.locator('.tt--scale').evaluate(node => node.classList.contains('tt--vertical')), axes.Layout === 'Vertical')
  } else if (family === 'Grid') {
    assert.equal(await section.locator('[data-system]').first().getAttribute('data-system'), axes.System.toLowerCase())
    assert.equal(await section.locator('[data-display]').first().getAttribute('data-display'), axes.Display.toLowerCase())
  } else if (family === 'Meter') {
    assert.equal(await root.locator('.tt--meter').evaluate(node => node.classList.contains('tt--vertical')), axes.Orientation === 'Vertical')
    const mask = await root.locator('[data-part=track]').evaluate(node => node.style.maskImage || getComputedStyle(node).maskImage)
    assert.equal(axes.Fill === 'Segmented', mask !== 'none' && mask !== '')
  } else if (family === 'Sparkline') {
    assert.equal(await root.getAttribute('data-plot'), axes.Plot.toLowerCase())
  } else if (family === 'MovementTrail') {
    assert.equal(await root.getAttribute('data-path'), axes.Path.toLowerCase())
  } else if (family === 'Counter' || family === 'Delta' || family === 'Controls' || family === 'FaceKeys') {
    const attr = family === 'Counter' || family === 'Delta' || family === 'Controls' || family === 'FaceKeys' ? 'data-layout' : ''
    const value = family === 'FaceKeys' ? axes.Style : axes.Layout
    assert.equal(await root.getAttribute(attr), value.toLowerCase())
  } else if (family === 'Panel') {
    assert.equal(await root.getAttribute('data-title-style'), axes.TitleStyle.toLowerCase())
  } else if (family === 'Header') {
    assert.equal(await root.getAttribute('data-treatment'), axes.Style.toLowerCase())
  } else if (family === 'Status') {
    assert.equal(await section.locator('[data-totem=Chip] [data-treatment]').first().getAttribute('data-treatment'), axes.Values.toLowerCase())
  } else if (family === 'Marker') {
    assert.equal(await section.locator('[data-shape]').first().getAttribute('data-shape'), axes.Shape.toLowerCase())
  } else if (family === 'EventLanes') {
    assert.equal(await root.getAttribute('data-density'), axes.Density.toLowerCase())
  } else if (family === 'Playhead') {
    assert.equal(await root.getAttribute('data-treatment'), axes.Style.toLowerCase())
  } else if (family === 'TimeAxis') {
    assert.equal(await root.getAttribute('data-ticks'), axes.Ticks.toLowerCase())
  } else if (family === 'Callout') {
    assert.equal(await root.getAttribute('data-accent'), axes.Accent.toLowerCase())
  } else if (family === 'WheelSlot') {
    assert.equal(await root.getAttribute('data-state'), axes.State.toLowerCase())
    assert.equal(await root.getAttribute('data-edge'), axes.Edge.toLowerCase())
  } else if (family === 'IdeaWheel') {
    assert.equal(await root.getAttribute('data-selection'), axes.Selection.toLowerCase())
  } else if (family === 'Scope') {
    assert.match(await section.locator('[data-totem="Scope"] > [data-part="core"] > [data-part="plot"]').getAttribute('aria-label'), new RegExp('^' + axes.Sweep.toLowerCase()))
  } else if (family === 'Blip') {
    const kind = axes.Kind.toLowerCase()
    if (kind === 'tick' || kind === 'chevron') assert.equal(await section.locator('[data-kind]').getAttribute('data-kind'), kind)
    else assert.equal(await section.locator('[data-shape]').getAttribute('data-shape'), kind)
  } else if (family === 'Spectrum') {
    const labels = (await root.locator('.tt--numbers span').allTextContents()).join()
    assert.equal(labels, axes.Curve === 'Log' ? '20,100,1K,20K' : '20,5K,10K,15K,20K')
  } else if (family === 'Log') {
    assert.equal(await root.locator('[data-part=level]').count() > 0, axes.Detail === 'Full')
  } else if (family === 'Table') {
    assert.equal(await root.getByRole('button').count(), axes.Rows === 'Selectable' ? 5 : 0)
  } else if (family === 'Chart') {
    assert.equal(await root.getAttribute('data-plot'), axes.Plot.toLowerCase())
  } else if (family === 'Waveform') {
    assert.equal(await root.locator('[data-part=selection]').count(), axes.Range === 'Selected' ? 1 : 0)
  } else if (family === 'Globe') {
    assert.equal(await root.getAttribute('data-projection'), axes.Projection.toLowerCase())
  } else if (family === 'Heatmap' || family === 'Dialog') {
    assert.equal(await root.getAttribute('data-tone'), axes.Tone.toLowerCase())
  } else if (family === 'Alert') {
    assert.equal(await root.getAttribute('data-level'), axes.Level.toLowerCase())
  } else if (family === 'ChatOutput') {
    assert.equal(await root.getAttribute('data-highlight'), axes.Highlight.toLowerCase())
    assert.equal(await root.getAttribute('data-size'), axes.Size.toLowerCase())
  }
}

export async function driveVariant(page, family, axes) {
  const id = familyIds[family]
  const section = specimen(page, family)
  if (await section.count() === 0) await openEntry(page, id)
  for (const [axis, value] of Object.entries(axes)) {
    if (axis === 'State' && signalExports.includes(family)) continue
    if (family === 'Switch' && axis === 'Position') {
      await choose(section, 'Position', value)
      continue
    }
    if (family === 'OptionRow' && axis === 'Selection') {
      await choose(section, 'Selection', value)
      continue
    }
    if (family === 'Selector' && axis === 'Choice') {
      await choose(section, 'Choice', value)
      continue
    }
    if (family === 'Transport' && axis === 'Playback') {
      await choose(section, 'Playback', value)
      continue
    }
    const axisControl = section.locator(`[data-catalog-axis="${axis}"]`)
    if (await axisControl.count()) await choose(section, axis, value)
  }
  if (signalExports.includes(family)) {
    if (family === 'Switch') {
      const on = axes.Position === 'On'
      const sw = section.getByRole('switch', { name: 'MONITOR' })
      if ((await sw.getAttribute('aria-checked')) !== String(on)) {
        await choose(section, 'Position', axes.Position)
      }
      assert.equal(await sw.getAttribute('aria-checked'), String(on))
    }
    if (family === 'Fader') {
      assert.equal(await section.getByRole('slider', { name: 'GAIN' }).getAttribute('aria-orientation'), axes.Orientation.toLowerCase())
    }
    if (family === 'Selector') {
      assert.equal(await section.getByRole('radiogroup', { name: 'SOURCE' }).getByRole('radio', { checked: true }).getAttribute('value'), axes.Choice)
    }
    if (family === 'OptionRow') {
      assert.equal(await section.getByRole('button', { name: 'KICK 03' }).getAttribute('aria-pressed'), String(axes.Selection === 'Selected'))
    }
    if (family === 'Transport') {
      assert.equal(await section.locator('[data-playback]').getAttribute('data-playback'), axes.Playback.toLowerCase())
    }
    await applySignalState(page, section, family, axes.State)
  } else {
    await assertReadout(section, family, axes)
  }
}

async function checkSharedState(page) {
  const fader = specimen(page, 'Fader')
  const gain = fader.getByRole('slider', { name: 'GAIN' })
  await gain.press('End')
  assert.equal(await specimen(page, 'Value').locator('[data-totem=Value] [data-part=value]').textContent(), '100')
  assert.equal(await specimen(page, 'Meter').locator('meter').getAttribute('value'), '100')
  assert.match(await specimen(page, 'Sparkline').locator('[data-totem=Sparkline] svg').getAttribute('aria-label'), /latest 100$/)
  assert.equal(await specimen(page, 'Delta').locator('[data-part=difference] [data-part=value]').textContent(), '+50')
  await page.getByRole('button', { name: 'Reset Fader' }).click()
  assert.equal(await gain.inputValue(), '70')
  assert.equal(await specimen(page, 'Value').locator('[data-totem=Value] [data-part=value]').textContent(), '70')

  const lamp = specimen(page, 'StateLamp')
  await choose(lamp, 'State', 'Pending')
  assert.equal(await lamp.locator('[data-state]').getAttribute('data-state'), 'pending')
  await specimen(page, 'Switch').getByRole('switch', { name: 'MONITOR' }).click()
  assert.equal(await specimen(page, 'Switch').getByRole('switch', { name: 'MONITOR' }).getAttribute('aria-checked'), 'false')
  assert.equal(await lamp.locator('[data-state]').getAttribute('data-state'), 'pending')
  await page.getByRole('button', { name: 'Reset StateLamp' }).click()
  assert.equal(await lamp.locator('[data-state]').getAttribute('data-state'), 'on')
  assert.equal(await specimen(page, 'Switch').getByRole('switch', { name: 'MONITOR' }).getAttribute('aria-checked'), 'true')
  await specimen(page, 'Switch').getByRole('switch', { name: 'MONITOR' }).click()
  assert.equal(await lamp.locator('[data-state]').getAttribute('data-state'), 'off')
  await page.getByRole('button', { name: 'Reset Switch' }).click()
  assert.equal(await lamp.locator('[data-state]').getAttribute('data-state'), 'on')

  const live = specimen(page, 'Live')
  await choose(live, 'State', 'Offline')
  assert.equal(await live.locator('[data-state]').getAttribute('data-state'), 'offline')
  await specimen(page, 'Transport').getByRole('button', { name: 'Play' }).click()
  assert.equal(await specimen(page, 'Transport').locator('[data-playback]').getAttribute('data-playback'), 'playing')
  assert.equal(await live.locator('[data-state]').getAttribute('data-state'), 'live')
  await page.getByRole('button', { name: 'Reset Transport' }).click()
  assert.equal(await live.locator('[data-state]').getAttribute('data-state'), 'held')

  const scrub = specimen(page, 'Scrubber').getByRole('slider', { name: 'SEEK' })
  await scrub.fill('36')
  await scrub.dispatchEvent('input')
  await scrub.dispatchEvent('change')
  assert.equal(await specimen(page, 'TimeAxis').locator('[data-part=elapsed]').textContent(), '00:36')
  await choose(specimen(page, 'Time'), 'Format', 'Elapsed')
  assert.match(await specimen(page, 'Time').locator('[data-totem=Time]').innerText(), /00:36/)
  await page.getByRole('button', { name: 'Reset Scrubber' }).click()
  assert.equal(await specimen(page, 'TimeAxis').locator('[data-part=elapsed]').textContent(), '00:24')

  await specimen(page, 'TriggerPad').getByRole('button', { name: 'HIT' }).click()
  assert.match(await specimen(page, 'Counter').innerText(), /1/)
  await page.getByRole('button', { name: 'Reset TriggerPad' }).click()

  await choose(specimen(page, 'IdeaWheel'), 'Selection', 'Fork')
  assert.equal(await specimen(page, 'IdeaWheel').locator('[data-totem=IdeaWheel]').getAttribute('data-selection'), 'fork')
  assert.match(await specimen(page, 'WheelSlot').innerText(), /FORK/)
  await page.getByRole('button', { name: 'Reset IdeaWheel' }).click()
}

/** Load and reload every entry's link. The entries are independent, so several pages share them. */
export async function checkDeepLinks(browser, root) {
  const queue = Object.entries(familyIds)
  await Promise.all(Array.from({ length: 5 }, async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    page.setDefaultTimeout(20000)
    const issues = []
    page.on('pageerror', e => issues.push(e.message))
    page.on('console', msg => { if (['error','warning'].includes(msg.type())) issues.push(msg.text()) })
    for (let entry; (entry = queue.shift());) {
      const [exportName, id] = entry
      const arrive = async () => {
        await page.locator(`[data-catalog-specimen="${exportName}"] [data-totem="${exportName}"]`).first()
          .waitFor({ state: exportName === 'Dialog' ? 'attached' : 'visible' })
        assert.equal(await page.locator(`[data-catalog-entry="${id}"]`).getAttribute('aria-current'), 'page')
        await sectionInView(page, id)
      }
      await page.goto(root + '#component/' + id, { waitUntil: 'networkidle' })
      await arrive()
      await page.reload({ waitUntil: 'networkidle' })
      await arrive()
    }
    assert.deepEqual(issues, [])
    await page.close()
  }))
  console.log('Every catalog link opens its entry, and again after a reload')
}

export async function checkCatalogEntries(page, root) {
  await page.goto(root + '#catalog', { waitUntil: 'networkidle' })
  const ids = await page.locator('[data-catalog-entry]').evaluateAll(nodes => nodes.map(node => node.dataset.catalogEntry))
  const streams = await page.locator('[data-catalog-entry]').evaluateAll(nodes => nodes.map(node => node.dataset.catalogStream))
  const familyEntryIds = ids.filter((_, index) => streams[index] === 'signal' || streams[index] === 'readout')
  const helperEntryIds = ids.filter((_, index) => streams[index] === 'helper')
  assertCatalogIndex(familyEntryIds)
  assertHelperIndex(helperEntryIds)
  assert.equal(streams.filter(stream => stream === 'signal').length, 21)
  assert.equal(streams.filter(stream => stream === 'readout').length, 40)
  assert.equal(streams.filter(stream => stream === 'helper').length, 3)
  assert.equal(await page.locator('[data-catalog-recipes][data-catalog-entry]').count(), 0)
  assert.ok(await page.locator('[data-catalog-recipes]').count())
  const specimens = await page.locator('[data-catalog-specimen]').evaluateAll(nodes => nodes.map(node => node.dataset.catalogSpecimen))
  const familySpecimens = specimens.filter(name => publicExports.includes(name))
  const helperSpecimens = specimens.filter(name => helperExports.includes(name))
  assert.equal(familySpecimens.length, 61)
  assert.equal(helperSpecimens.length, 3)
  assert.deepEqual([...familySpecimens].sort(), [...publicExports].sort())
  assert.deepEqual([...helperSpecimens].sort(), [...helperExports].sort())
  assert.deepEqual(familySpecimens.slice(0, 21), signalExports)
  assert.equal(familySpecimens.filter(name => readoutExports.includes(name)).length, 40)
  assert.equal(await page.locator('.stage').getByText('Keep the individual parts minimal.', { exact: false }).count(), 0)
  const visualOrder = await page.evaluate(() => {
    const reading = nodes => [...nodes].sort((a, b) => {
      const ar = a.getBoundingClientRect()
      const br = b.getBoundingClientRect()
      return ar.top - br.top || ar.left - br.left
    }).map(node => node.dataset.catalogSpecimen)
    const grids = [...document.querySelectorAll('.catalog-grid')]
    const index = stream => [...document.querySelectorAll(`[data-catalog-entry][data-catalog-stream="${stream}"]`)]
      .map(node => node.dataset.catalogExport)
    return {
      signals: reading(grids[0].querySelectorAll('[data-catalog-specimen]')),
      readouts: reading(grids[1].querySelectorAll('[data-catalog-specimen]')),
      helpers: reading(grids[2].querySelectorAll('[data-catalog-specimen]')),
      indexSignals: index('signal'),
      indexReadouts: index('readout'),
      indexHelpers: index('helper')
    }
  })
  assert.deepEqual(visualOrder.signals, visualOrder.indexSignals)
  assert.deepEqual(visualOrder.readouts, visualOrder.indexReadouts)
  assert.deepEqual(visualOrder.helpers, visualOrder.indexHelpers)
  assert.deepEqual(visualOrder.signals, signalExports)
  assert.deepEqual(visualOrder.helpers, helperExports)

  assert.throws(() => assertCatalogIndex(familyEntryIds.filter(id => id !== 'opt')))

  for (const id of familyEntryIds) {
    await openEntry(page, id)
  }

  await checkHelperEntries(page, root)

  await page.goto(root + '#opt', { waitUntil: 'networkidle' })
  await page.locator('[data-catalog-specimen="OptionRow"] [data-totem="OptionRow"]').first().waitFor()
  assert.equal(await page.locator('[data-catalog-entry="opt"]').getAttribute('aria-current'), 'page')
  await sectionInView(page, 'opt')
  await page.locator('[data-catalog-entry="btn"]').click()
  await page.goBack()
  await page.waitForFunction(() => location.hash === '#opt')
  assert.equal(await page.locator('[data-catalog-entry="opt"]').getAttribute('aria-current'), 'page')
  await sectionInView(page, 'opt')
  await page.goForward()
  await page.waitForFunction(() => location.hash === '#component/btn' || location.hash === '#btn')
  assert.equal(await page.locator('[data-catalog-entry="btn"]').getAttribute('aria-current'), 'page')

  await page.locator('[data-catalog-entry="btn"]').focus()
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.catalogEntry), 'switch')
  await page.keyboard.press('End')
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.catalogRecipes !== undefined || document.activeElement?.textContent?.includes('Recipes')), true)
  await page.keyboard.press('Home')
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.catalogEntry), 'btn')

  const nav = page.locator('nav.index')
  assert.equal(await nav.evaluate(node => getComputedStyle(node).position), 'sticky')
  await page.locator('#component-chat').scrollIntoViewIfNeeded()
  const navBox = await nav.boundingBox()
  assert.ok(navBox && navBox.y >= 0 && navBox.y < 80, 'sticky left nav stayed in view')

  await openEntry(page, 'fader')
  const gain = specimen(page, 'Fader').getByRole('slider', { name: 'GAIN' })
  await gain.press('End')
  assert.equal(await gain.inputValue(), '100')
  await page.getByRole('button', { name: 'Reset catalog' }).click()
  assert.equal(await specimen(page, 'Fader').getByRole('slider', { name: 'GAIN' }).inputValue(), '70')
  assert.equal((await specimen(page, 'Fader').getByRole('slider', { name: 'GAIN' }).boundingBox()).width, 181)

  const opt = await openEntry(page, 'opt')
  const row = opt.getByRole('button', { name: 'KICK 03' })
  assert.equal(await row.getAttribute('aria-pressed'), 'true')
  await row.click()
  assert.equal(await row.getAttribute('aria-pressed'), 'false')
  await row.press('Space')
  assert.equal(await row.getAttribute('aria-pressed'), 'true')
  await row.press('Enter')
  assert.equal(await row.getAttribute('aria-pressed'), 'false')
  await opt.getByRole('button', { name: 'Optionally maximal settings' }).click()
  await opt.getByRole('button', { name: 'BINDING', exact: true }).click()
  await opt.getByRole('button', { name: 'METADATA', exact: true }).click()
  await opt.getByRole('button', { name: 'CONFIDENCE', exact: true }).click()
  await opt.getByRole('switch', { name: 'CONFIDENCE 0' }).click()
  await opt.getByRole('button', { name: 'PREVIEW', exact: true }).click()
  assert.equal(await opt.locator('[data-part=binding]').count(), 1)
  assert.equal(await opt.locator('[data-part=metadata]').count(), 1)
  assert.equal(await opt.locator('[data-part=confidence] [data-part=value]').textContent(), '0')
  assert.equal(await opt.locator('[data-part=preview]').count(), 1)
  await page.getByRole('button', { name: 'Reset OptionRow' }).click()
  const resetOpt = specimen(page, 'OptionRow')
  assert.equal(await resetOpt.getByRole('button', { name: 'KICK 03' }).getAttribute('aria-pressed'), 'true')
  assert.equal(await resetOpt.locator('[data-part=binding], [data-part=metadata], [data-part=confidence], [data-part=preview]').count(), 0)

  await page.getByRole('button', { name: 'Reset catalog' }).click()
  await checkSharedState(page)
  await page.getByRole('button', { name: 'Reset catalog' }).click()

  const pairs = manifestPairs()
  assert.equal(pairs.length, 290)
  assert.equal(pairs.filter(pair => signalExports.includes(pair.family)).length, 140)
  assert.equal(pairs.filter(pair => !signalExports.includes(pair.family)).length, 150)
  const seen = new Set()
  for (const pair of pairs) {
    await driveVariant(page, pair.family, pair.axes)
    seen.add(pair.family + '|' + pair.variant)
  }
  assert.equal(seen.size, 290)
  for (const pair of pairs) assert.ok(seen.has(pair.family + '|' + pair.variant), pair.family + ' ' + pair.variant)
  console.log('Catalog entries, OPT, reset, shared state and 290 variants passed')
}

async function checkHelperEntries(page, root) {
  for (const [exportName, id] of Object.entries(helperIds)) {
    await page.locator(`[data-catalog-entry="${id}"]`).click()
    const section = specimen(page, exportName)
    await section.waitFor()
    await page.waitForFunction(target => location.hash === '#component/' + target || location.hash === '#' + target, id)
    assert.equal(await page.locator(`[data-catalog-entry="${id}"]`).getAttribute('aria-current'), 'page')
    await sectionInView(page, id)
    assert.ok(await section.locator(`[data-catalog-helper="${exportName}"]`).count(), exportName + ' helper specimen')
    await page.goto(root + '#component/' + id, { waitUntil: 'networkidle' })
    await specimen(page, exportName).locator(`[data-catalog-helper="${exportName}"]`).waitFor()
    assert.equal(await page.locator(`[data-catalog-entry="${id}"]`).getAttribute('aria-current'), 'page')
    await sectionInView(page, id)
  }

  const context = specimen(page, 'ParallaxContext')
  const field = context.locator('.tt--parallax')
  const back = context.locator('[data-parallax-layer]').nth(0)
  const front = context.locator('[data-parallax-layer]').nth(1)
  const box = await field.boundingBox()
  await page.mouse.move(box.x + box.width - 6, box.y + 8)
  await page.waitForTimeout(250)
  assert.notEqual(await back.getAttribute('style'), await front.getAttribute('style'))
  await choose(context, 'Motion', 'Off')
  await page.waitForTimeout(80)
  assert.match(await back.getAttribute('style'), /translate\(0px, 0px\)/)
  await choose(context, 'Motion', 'On')
  await choose(context, 'Input', 'Manual')
  await page.waitForTimeout(250)
  assert.notEqual(await front.getAttribute('style'), 'transform: translate(0px, 0px)')
  await page.getByRole('button', { name: 'Reset ParallaxContext' }).click()
  const resetContext = specimen(page, 'ParallaxContext')
  assert.equal(await resetContext.getByRole('radio', { name: 'Pointer', exact: true }).getAttribute('aria-checked'), 'true')
  assert.equal(await resetContext.getByRole('radio', { name: 'On', exact: true }).getAttribute('aria-checked'), 'true')

  const layer = specimen(page, 'Layer')
  const liveLayer = layer.locator('[data-parallax-layer]')
  assert.equal(await liveLayer.getAttribute('data-interactive'), 'true')
  assert.equal(await liveLayer.getAttribute('aria-hidden'), null)
  const fader = layer.getByRole('slider', { name: 'Helper layer gain' })
  await fader.waitFor()
  const before = await fader.inputValue()
  await fader.press(before === '100' ? 'ArrowLeft' : 'ArrowRight')
  assert.notEqual(await fader.inputValue(), before)
  await choose(layer, 'Role', 'Decorative')
  assert.equal(await layer.locator('[data-parallax-layer]').getAttribute('aria-hidden'), 'true')
  assert.equal(await layer.locator('[data-parallax-layer]').evaluate(node => getComputedStyle(node).pointerEvents), 'none')
  await choose(layer, 'Depth', 'Back')
  const layerBox = await layer.locator('.tt--parallax').boundingBox()
  await page.mouse.move(layerBox.x + layerBox.width - 6, layerBox.y + 8)
  await page.waitForTimeout(250)
  assert.match(await layer.locator('[data-parallax-layer]').getAttribute('style'), /translate\((-?\d+)px, (-?\d+)px\)/)
  await page.getByRole('button', { name: 'Reset Layer' }).click()
  const resetLayer = specimen(page, 'Layer')
  assert.equal(await resetLayer.getByRole('radio', { name: 'Interactive', exact: true }).getAttribute('aria-checked'), 'true')
  assert.equal(await resetLayer.getByRole('radio', { name: 'Front', exact: true }).getAttribute('aria-checked'), 'true')
  await resetLayer.getByRole('link', { name: 'Open parallax trial' }).click()
  await page.locator('#parallax').waitFor()
  await page.goto(root + '#catalog', { waitUntil: 'networkidle' })
}

export async function checkCatalogOverflow(browser, root) {
  for (const width of [1280, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    page.setDefaultTimeout(8000)
    const issues = []
    page.on('pageerror', err => issues.push(err.message))
    page.on('console', msg => { if (['error', 'warning'].includes(msg.type())) issues.push(msg.text()) })
    await page.goto(root + '#component/opt', { waitUntil: 'networkidle' })
    const fits = async label => {
      const size = await page.evaluate(() => ({
        html: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        width: innerWidth
      }))
      assert.ok(size.html <= size.width, label + ' html overflow at ' + width)
      assert.ok(size.body <= size.width, label + ' body overflow at ' + width)
    }
    await fits('opt')
    const columns = await page.locator('.specimens .catalog-grid').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)
    if (width === 1280) {
      assert.equal(await page.locator('nav.index').evaluate(node => getComputedStyle(node).position), 'sticky')
      assert.equal(columns, 4, 'desktop catalog grid packs four columns')
      const compact = await specimen(page, 'Panel').boundingBox()
      const chip = await specimen(page, 'Chip').boundingBox()
      const spanned = await specimen(page, 'Header').boundingBox()
      const full = await specimen(page, 'ChatOutput').boundingBox()
      assert.ok(compact && chip && Math.abs(chip.width - compact.width) < 4, 'compact Chip cell stays one column')
      assert.ok(compact && spanned && spanned.width > compact.width + 40, 'wide Header cell spans columns')
      assert.ok(full && compact && full.width > compact.width * 2, 'ChatOutput spans the readout grid')
      const ftagLine = await specimen(page, 'FrequencyTag').locator('h3').evaluate(node => {
        const code = node.querySelector('.code')
        return Math.abs(code.getBoundingClientRect().top - node.getBoundingClientRect().top) < 4
      })
      assert.ok(ftagLine, 'FrequencyTag name and code stay on one line')
      const fader = specimen(page, 'Fader')
      const faderBox = await fader.boundingBox()
      const faderOrient = await fader.locator('[data-catalog-axis="Orientation"] [role="radiogroup"]').boundingBox()
      assert.ok(faderBox && faderOrient && faderOrient.x - faderBox.x < 24, 'Fader orientation stays left-aligned')
      const emptySlot = await page.evaluate(() => {
        const blip = document.querySelector('[data-catalog-specimen="Blip"]')
        const grid = blip.closest('.catalog-grid')
        const box = blip.getBoundingClientRect()
        const gridBox = grid.getBoundingClientRect()
        const x = Math.min(gridBox.right - 8, box.right + 24)
        const y = box.top + 24
        const hit = document.elementFromPoint(x, y)
        const bg = getComputedStyle(grid).backgroundColor
        return { bg, empty: !hit?.closest('[data-catalog-specimen]'), ink: bg === 'rgb(7, 7, 10)' }
      })
      assert.equal(emptySlot.bg, 'rgb(7, 7, 10)', 'empty readout slot uses the page background')
      assert.ok(emptySlot.empty, 'empty readout slot is not a filled cell')
    } else {
      assert.equal(columns, 1, 'narrow catalog grid collapses to 1 column')
      const toggle = page.getByRole('button', { name: 'Catalog index' })
      await toggle.focus()
      const outline = await toggle.evaluate(node => getComputedStyle(node).outlineStyle + getComputedStyle(node).boxShadow)
      assert.ok(outline && outline !== 'none', 'visible index focus')
      await toggle.click()
      await fits('index')
    }
    assert.equal(await page.locator('[data-catalog-axis="Review"]').count(), 0)
    const optBox = await specimen(page, 'OptionRow').boundingBox()
    const selectionBox = await specimen(page, 'OptionRow').locator('[data-catalog-axis="Selection"] [role="radiogroup"]').boundingBox()
    assert.ok(optBox && selectionBox && selectionBox.x - optBox.x < 24, 'variant controls stay left-aligned at ' + width)
    const row = specimen(page, 'OptionRow').getByRole('button', { name: 'KICK 03' })
    await row.focus()
    const outline = await row.evaluate(node => getComputedStyle(node).outlineStyle + getComputedStyle(node).boxShadow)
    assert.ok(outline && outline !== 'none', 'visible focus')
    const box = await row.boundingBox()
    assert.ok(box && box.width > 0 && box.height > 0 && box.x >= 0 && box.x + box.width <= width + 1, 'clipped OPT')
    const gain = specimen(page, 'Fader').getByRole('slider', { name: 'GAIN' })
    const gainBox = await gain.boundingBox()
    assert.ok(gainBox && gainBox.x >= 0 && gainBox.x + gainBox.width <= width + 1, 'clipped Fader')
    await page.goto(root + '#recipes', { waitUntil: 'networkidle' })
    await fits('recipes')
    await page.goto(root + '#component/chat', { waitUntil: 'networkidle' })
    await choose(specimen(page, 'ChatOutput'), 'Size', 'Reading')
    await fits('chat')
    const chatBox = await specimen(page, 'ChatOutput').locator('[data-totem=ChatOutput]').boundingBox()
    assert.ok(chatBox && chatBox.x >= 0 && chatBox.x + chatBox.width <= width + 1, 'clipped ChatOutput')
    if (width === 1280) {
      await page.goto(root + '#catalog', { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'Preview magnification' }).click()
      await fits('zoom')
      const zoomed = await page.evaluate(() => {
        const cells = [...document.querySelectorAll('[data-catalog-specimen]')]
        return cells.filter(cell => {
          const box = cell.getBoundingClientRect()
          return box.right > innerWidth + 1 || box.left < -1
        }).map(cell => cell.dataset.catalogSpecimen)
      })
      assert.deepEqual(zoomed, [], '2x catalog cells stay inside the viewport')
    }
    assert.deepEqual(issues, [])
    await page.close()
  }
  console.log('Catalog overflow, focus and clipping checks passed')
}
