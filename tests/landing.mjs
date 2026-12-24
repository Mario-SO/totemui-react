import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { publicExports } from './catalog.mjs'

// Too large to share the opening screen with everything else. The consoles below run on them.
const below = ['StepGrid', 'Log', 'Table']
// These appear in the templates instead.
export const inTemplates = ['Alert', 'Chart', 'CommandMenu', 'Dialog', 'Envelope', 'Globe', 'Heatmap', 'Piano', 'Tabs', 'Tree', 'Waveform']

async function checkMagnification(page) {
  const header = page.locator('main > header')
  assert.doesNotMatch(await header.innerText(), /GLACIER|PX 1/)
  const fps = header.getByRole('combobox', { name: 'Motion FPS' })
  const original = await fps.inputValue()
  await fps.selectOption('30')
  assert.equal(await page.locator('.stage [data-part=motion]').textContent(), 'MOT 30')
  const zoom = header.getByRole('radiogroup', { name: 'Demo magnification' })
  const normal = zoom.getByRole('radio', { name: '1×' })
  const double = zoom.getByRole('radio', { name: '2×' })
  const measure = () => page.evaluate(() => ({
    pads: [...document.querySelectorAll(':is(.field, article) [data-totem=XYPad] [data-part=control]')].map(node => {
      const { width, height } = node.getBoundingClientRect()
      return [width, height]
    }),
    fonts: [...document.querySelectorAll('article h1, article p')].map(node => getComputedStyle(node).fontSize),
    overflow: document.documentElement.scrollWidth > innerWidth
  }))
  assert.ok(await normal.isChecked(), 'default magnification')
  for (const width of [849, 1536]) {
    await page.setViewportSize({ width, height: 768 })
    const base = await measure()
    assert.equal(base.pads.length, 2)
    await double.click()
    assert.ok(await double.isChecked())
    const enlarged = await measure()
    assert.deepEqual(enlarged.pads, base.pads.map(([w, h]) => [2 * w, 2 * h]))
    assert.deepEqual(enlarged.fonts, base.fonts)
    assert.equal(enlarged.overflow, false, '2× overflow at ' + width)
    await normal.click()
    assert.deepEqual(await measure(), base)
  }
  assert.equal(await fps.inputValue(), '30')
  await fps.selectOption(original)
}

async function checkSpirals(page) {
  for (const container of ['.field', 'article']) {
    const pad = page.locator(container + ' [data-totem=XYPad]')
    const point = pad.locator('[data-part=point]')
    const position = () => point.getAttribute('style')
    const moves = async () => {
      const initial = await position()
      await page.waitForFunction(([node, start]) => node.getAttribute('style') !== start,
        [await point.elementHandle(), initial])
    }
    await pad.scrollIntoViewIfNeeded()
    const still = await position()
    await page.waitForTimeout(180)
    assert.equal(await position(), still, 'reduced motion freezes the pad')
    const trace = () => pad.locator('[data-part=trace] path').evaluateAll(paths => paths.map(p => p.getAttribute('d')))
    const original = await trace()
    assert.equal(original.length, 17)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await moves()
    await moves()
    const advanced = await trace()
    assert.deepEqual(advanced.slice(0, 12), original.slice(original.indexOf(advanced[0])).slice(0, 12),
      'existing spiral segments stay on the same pixels as the tip moves')
    await pad.locator('[data-part=control]').click({ position: { x: 20, y: 40 } })
    const manual = await position()
    await page.waitForTimeout(200)
    assert.equal(await position(), manual, 'manual position holds while focused')
    await page.keyboard.press('ArrowUp')
    assert.notEqual(await position(), manual)
    await page.locator(':focus').blur()
    await moves()
    await page.emulateMedia({ reducedMotion: 'reduce' })
  }
}

async function checkOffscreenPanel(browser, root) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'no-preference' })
  await page.goto(root, { waitUntil: 'networkidle' })
  const changes = () => page.locator('.stage').evaluate(stage => new Promise(done => {
    const changed = new Set()
    const observer = new MutationObserver(list => {
      for (const { target } of list) {
        const node = target.nodeType === 1 ? target : target.parentElement
        changed.add(node.closest('section')?.getAttribute('aria-label') ?? 'other')
      }
    })
    observer.observe(stage, { subtree: true, childList: true, attributes: true, characterData: true })
    setTimeout(() => { observer.disconnect(); done([...changed]) }, 700)
  }))
  const seek = page.locator('.stage').getByRole('slider', { name: 'Seek' })
  const checkMoving = async when => {
    const moving = await changes()
    for (const name of ['Sequence', 'Playback', 'Mixer', 'Spectrum', 'Stereo levels', 'Scope', 'Position'])
      assert.ok(moving.includes(name), `${name} moves ${when}`)
  }
  await checkMoving('on screen')
  await page.locator('#console-intercept').scrollIntoViewIfNeeded()
  await page.waitForTimeout(200)
  const held = Number(await seek.inputValue())
  assert.deepEqual(await changes(), [], 'the panel rests off screen')
  assert.equal(Number(await seek.inputValue()), held, 'the playhead holds off screen')
  await page.evaluate(() => scrollTo(0, 0))
  await checkMoving('back on screen')
  assert.equal(await page.locator('.stage').getByRole('group', { name: 'Playback' }).getAttribute('data-playback'), 'playing')
  await page.close()
}

async function checkWheels(page, article) {
  const panel = page.getByRole('region', { name: 'Idea wheel' })
  const wheel = panel.getByRole('slider', { name: 'Idea direction' })
  const dial = wheel.locator('[data-totem=IdeaWheel]')
  const selected = '[data-totem=WheelSlot][data-state=selected] [data-part=label]'
  const slot = panel.getByRole('group', { name: 'Slot' }).locator('[data-part=value]')
  const pin = panel.getByRole('button', { name: 'PIN' })
  const { x, y, width, height } = await dial.boundingBox()
  const pointAt = i => page.mouse.move(
    x + width * (0.5 + 0.4 * Math.sin(i * Math.PI / 4)),
    y + height * (0.5 - 0.4 * Math.cos(i * Math.PI / 4))
  )
  const directions = ['fork', 'hold', 'expand', 'cut', 'reframe', 'cite', 'branch', 'synth']
  await pointAt(0)
  const needle = dial.locator('svg[data-part=needle] path')
  const north = await needle.getAttribute('d')
  await pointAt(0.4)
  assert.notEqual(await needle.getAttribute('d'), north, 'needle follows the pointer within a sector')
  assert.equal(await dial.getAttribute('data-selection'), 'fork')
  for (const [i, name] of directions.entries()) {
    await pointAt(i)
    assert.equal(await dial.getAttribute('data-selection'), name)
    assert.equal(await wheel.locator(selected).textContent(), name.toUpperCase())
  }
  await page.mouse.move(0, 0)
  assert.equal(await dial.getAttribute('data-selection'), 'expand', 'hover only previews')

  await wheel.getByText('FORK', { exact: true }).click()
  assert.equal(await slot.textContent(), '1')
  assert.equal(await pin.getAttribute('aria-pressed'), 'false')
  await pointAt(0)
  await page.mouse.down()
  await pointAt(6)
  await page.mouse.up()
  await page.mouse.move(0, 0)
  assert.equal(await wheel.locator(selected).textContent(), 'BRANCH')
  assert.equal(await slot.textContent(), '7')
  await wheel.press('ArrowRight')
  assert.equal(await slot.textContent(), '8')
  assert.equal(await pin.getAttribute('aria-pressed'), 'true')

  const example = article.getByRole('slider', { name: 'Idea direction' })
  await example.getByText('CUT', { exact: true }).click()
  await page.mouse.move(0, 0)
  assert.equal(await example.locator(selected).textContent(), 'CUT')
  assert.equal(await wheel.locator(selected).textContent(), 'SYNTH')
}

async function checkConsoles(page) {
  const consoles = page.getByRole('region', { name: 'Instruments' })
  assert.equal(await consoles.locator('.intro, .jump, #consoles-title').count(), 0)
  assert.deepEqual(await consoles.locator('.console h2').allTextContents(),
    ['01 RF SPECTRUM / SIGNAL INTERCEPT', '02 SECTOR TRAFFIC / TELEMETRY', '03 MODULAR SYNTH / SEQUENCER'])
  assert.ok(await page.evaluate(() => {
    const readme = document.querySelector('main article').getBoundingClientRect()
    return document.querySelector('.consoles').getBoundingClientRect().top >= readme.bottom
  }), 'consoles sit below the call to action')
  assert.equal(await consoles.locator('.sig').count(), 0, 'no literal SIG chrome under panel titles')
  assert.equal(await consoles.locator('[data-totem=Label]').filter({ hasText: /^\s*SIG\s*$/ }).count(), 0)

  const intercept = page.locator('#console-intercept')
  const tag = title => intercept.locator('[data-totem=DataTag]').filter({ hasText: title }).locator('[data-part=value]')
  const rssi = await tag('RSSI').textContent()
  await intercept.getByRole('slider', { name: 'GAIN' }).press('Home')
  assert.notEqual(await tag('RSSI').textContent(), rssi, 'gain moves RSSI')
  const field = intercept.getByRole('textbox', { name: 'FREQ / FILTER' })
  await field.fill('435.05')
  await field.press('Enter')
  assert.match(await intercept.locator('[data-totem=FrequencyTag]').first().textContent(), /435\.050/)
  await field.fill('SSB')
  await field.press('Enter')
  assert.equal(await intercept.getByRole('radio', { name: 'SSB' }).getAttribute('aria-checked'), 'true')
  await intercept.getByRole('switch', { name: 'LOCK' }).click()
  assert.equal(await intercept.getByRole('slider', { name: 'COARSE' }).getAttribute('aria-disabled'), 'true')
  await intercept.getByRole('button', { name: 'CAPTURE' }).click()
  assert.match(await intercept.locator('[data-totem=Live]').textContent(), /HOLD/)
  await intercept.focus()
  await page.keyboard.press('q')
  assert.match(await intercept.locator('[data-totem=Live]').textContent(), /LIVE/)

  const traffic = page.locator('#console-traffic')
  await traffic.getByRole('button', { name: 'Select KR07', exact: true }).click()
  assert.match(await traffic.locator('[data-totem=Panel]').filter({ hasText: 'TELEMETRY' }).first().textContent(), /KR07/)
  await traffic.getByRole('button', { name: 'ISSUE' }).click()
  assert.match(await traffic.locator('[data-totem=ChatOutput]').textContent(), /KR07 CLB FL320/)
  const x = traffic.getByRole('slider', { name: 'Sector cursor E' })
  await x.press('End')
  assert.equal(await x.inputValue(), '64')
  const lock = traffic.locator('[data-totem=Label]').filter({ hasText: 'LOCK' })
  assert.equal(await lock.count(), 0)
  await traffic.getByRole('button', { name: 'VECTOR' }).click()
  assert.equal(await lock.count(), 1)
  await traffic.focus()
  await page.keyboard.press('a')
  assert.match(await traffic.locator('[data-totem=Panel]').filter({ hasText: 'TELEMETRY' }).first().textContent(), /VL22/)

  const sequencer = page.locator('#console-sequencer')
  const cell = sequencer.getByRole('button', { name: 'BASS step 2', exact: true })
  assert.equal(await cell.getAttribute('aria-pressed'), 'false')
  await cell.click()
  assert.equal(await cell.getAttribute('aria-pressed'), 'true')
  await sequencer.getByRole('switch', { name: 'BYPASS' }).click()
  assert.match(await sequencer.locator('[data-totem=Chip]').filter({ hasText: 'VCF' }).textContent(), /BYP/)
  await sequencer.getByRole('switch', { name: 'REC' }).click()
  const kick = sequencer.getByRole('button', { name: 'KICK step 1', exact: true })
  assert.equal(await kick.getAttribute('aria-pressed'), 'true')
  await sequencer.focus()
  await page.keyboard.press('z')
  assert.equal(await kick.getAttribute('aria-pressed'), 'false', 'pad writes the current step while recording')
  await sequencer.getByRole('button', { name: 'Pause' }).click()
  assert.equal(await sequencer.getByRole('group', { name: 'Pattern transport' }).getAttribute('data-playback'), 'paused')
  await sequencer.getByRole('button', { name: 'Forward' }).click()
  assert.match(await sequencer.locator('[data-totem=Header]').textContent(), /STEP 05/)

  const spills = await page.evaluate(() => {
    const bad = []
    for (const c of document.querySelectorAll('.console')) {
      const cr = c.getBoundingClientRect()
      for (const el of c.querySelectorAll('[data-totem]')) {
        const r = el.getBoundingClientRect()
        if (r.width < 2 || r.height < 2) continue
        if (r.bottom > cr.bottom + 2 || r.top < cr.top - 2 || r.right > cr.right + 2 || r.left < cr.left - 2) {
          bad.push(`${c.id} ${el.getAttribute('data-totem')} ${(el.textContent || '').trim().slice(0, 24)}`)
        }
      }
    }
    return bad
  })
  assert.deepEqual(spills, [], 'console children must stay inside their console')
}

async function checkConsoleLabels(page) {
  for (const width of [1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const clipped = await page.evaluate(() => {
      const bad = []
      const root = document.querySelector('.consoles')
      const nodes = root.querySelectorAll(
        '[data-totem="TriggerPad"] [data-part="face"] span, [data-totem="Chip"] [data-totem="Label"], [data-totem="Chip"] [data-totem="Value"], [data-totem="EventLanes"] [data-part="labels"] > div, button, [data-part="title"]'
      )
      for (const node of nodes) {
        if (!(node instanceof HTMLElement) || !node.textContent.trim()) continue
        if (node.scrollWidth > node.clientWidth + 1) {
          bad.push(`${node.closest('.console')?.id ?? 'consoles'} "${node.textContent.trim()}" ${node.scrollWidth}>${node.clientWidth}`)
        }
      }
      const patch = document.querySelector('#console-sequencer .patch')
      if (patch) {
        const chips = [...patch.querySelectorAll('[data-totem="Chip"]')]
        for (let i = 0; i < chips.length; i++) {
          const a = chips[i].getBoundingClientRect()
          for (let j = i + 1; j < chips.length; j++) {
            const b = chips[j].getBoundingClientRect()
            const overlap = a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1
            if (overlap) bad.push(`patch chips overlap ${i}/${j}`)
          }
        }
      }
      return bad
    })
    assert.deepEqual(clipped, [], 'clipped labels at ' + width)
  }
  await page.setViewportSize({ width: 1280, height: 720 })
}

export async function checkLanding(browser, root) {
  await checkOffscreenPanel(browser, root)
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(4000)
  try {
    await page.goto(root, { waitUntil: 'networkidle' })
    assert.equal(await page.locator('canvas').count(), 0)
    const source = readFileSync(new URL('../src/demo/landing/readme.md', import.meta.url), 'utf8')
    const normalize = text => text.replace(/\s+/g, ' ').trim()
    const article = page.getByRole('article')
    const copy = await article.locator('h1,h2,p,pre').allTextContents()
    // The port credits the original below the README.
    assert.equal(normalize(copy.pop()), 'Ported from the original TOTEMui for Svelte.')
    assert.equal(normalize(copy.join(' ')), normalize(source.replace(/^#+ /gm, '').replace(/^```.*$/gm, '')))
    const fences = [...source.matchAll(/^```[^\n]*\n([\s\S]*?)\n```$/gm)].map(match => match[1])
    assert.deepEqual(await article.locator('pre').allTextContents(), fences)
    const terms = await article.locator('mark').allTextContents()
    for (const term of ['Optionally Maximal', 'Signals', 'Readouts', 'inputs', 'outputs', 'OMRO']) {
      assert.ok(terms.includes(term), 'highlight ' + term)
    }
    assert.equal(await article.locator('p + figure:not(:has([data-totem]))').count(), 0)
    assert.equal(await article.locator('p:not(.note)').count(), 11)
    assert.equal(await article.locator('p:not(.note) + figure').count(), 11)
    assert.equal(await article.locator('pre').count(), 3)
    assert.ok(await article.locator('pre span.keyword, pre span.command, pre span.tag, pre span.component').count() > 0,
      'code snippets use syntax highlighting')
    assert.equal(await page.getByRole('heading', {level:1}).count(), 1)
    assert.deepEqual(await article.getByRole('heading', {level:2}).allTextContents(),
      ['Optionally Maximal', 'Signals and Readouts', 'Quickstart', 'License'])
    await checkMagnification(page)
    for (const width of [320, 342, 390, 566, 768, 849, 951, 1024, 1280]) {
      await page.setViewportSize({ width, height: 640 })
      const layout = await page.evaluate(() => {
        const inView = [...document.querySelectorAll('main > header [data-totem], .field [data-totem]')].filter(node => {
          const box = node.getBoundingClientRect()
          return box.width && box.height && box.top >= 0 && box.bottom <= innerHeight &&
            box.left >= 0 && box.right <= innerWidth && getComputedStyle(node).visibility === 'visible'
        })
        return {
          names: [...new Set(inView.map(node => node.dataset.totem))].sort(),
          overflow: [...document.querySelectorAll('body, main, section, article, figure')].filter(node =>
            node.scrollWidth > node.clientWidth + 1).map(node => node.className)
        }
      })
      assert.deepEqual(layout.overflow, [], 'overflow at ' + width)
      if (width >= 768) assert.deepEqual(layout.names, publicExports.filter(name => ![...below, ...inTemplates].includes(name)).sort(), 'above fold at ' + width)
    }

    const fader = page.locator('[data-totem="Fader"]').first()
    const slider = fader.getByRole('slider')
    const initial = await slider.inputValue()
    await slider.press(initial === await slider.getAttribute('max') ? 'ArrowLeft' : 'ArrowRight')
    const updated = await slider.inputValue()
    assert.notEqual(updated, initial)
    assert.equal(await fader.locator('[data-totem="Value"] [data-part="value"]').first().textContent(), updated)

    for (const name of below) assert.ok(await page.locator(`.consoles [data-totem="${name}"]`).count(), name + ' in a console')
    await checkWheels(page, article)
    await checkSpirals(page)
    await checkConsoles(page)
    await checkConsoleLabels(page)
    const faders = article.locator('figure').filter({has:page.locator('[data-totem=Fader]')})
    const linked = faders.nth(1).getByRole('slider')
    await linked.first().press('End')
    assert.deepEqual(await linked.evaluateAll(nodes => nodes.map(n => n.value)), ['100','100','100'])
    const xy = article.locator('[data-totem=XYPad]')
    await article.getByRole('button', { name:'TRAIL', exact:true }).click()
    assert.equal(await xy.locator('[data-totem=MovementTrail]').count(),0)
    await article.getByRole('button', { name:'TRAIL', exact:true }).click()
    assert.equal(await xy.locator('[data-totem=MovementTrail]').count(),1)
    await article.getByRole('link', { name: 'OPEN CATALOG' }).click()
    await page.waitForURL(root + '#catalog')
    await page.locator('[data-catalog-entry="btn"]').waitFor({ state: 'attached' })
    await page.goBack()
    await page.waitForURL(root)
    await fader.waitFor()
    assert.equal(await page.getByRole('link', { name: 'CATALOG', exact: true }).getAttribute('href'), '#catalog')
    const repo = 'https://github.com/Mario-SO/totemui-react'
    assert.equal(await page.getByRole('link', { name: 'GITHUB', exact: true }).getAttribute('href'), repo)
    assert.ok(await page.getByRole('link', { name: 'GITHUB', exact: true }).isVisible())
    await page.getByRole('link', { name: 'RECIPES' }).click()
    await page.locator('#instrument').waitFor()
    const catalogRepo = page.locator('main > header').getByRole('link', { name: 'GITHUB', exact: true })
    assert.equal(await catalogRepo.getAttribute('href'), repo)
    assert.ok(await catalogRepo.isVisible())
    assert.deepEqual(errors, [])
    console.log('Landing: 47 families above the fold, 3 more in the consoles, responsive layout, live fader, wheels, README examples, three consoles and routes passed')
  } finally { await page.close() }
}
