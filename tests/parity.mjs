// Compare this port with a checkout of TOTEMui for Svelte, element by element and pixel by pixel.
//
//   TOTEMUI_UPSTREAM=/path/to/totemui npm run parity
//
// The checkout needs its own `npm install`. PARITY_ONLY=text limits the run to matching steps.
import assert from 'node:assert/strict'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { driveVariant, familyIds, liveTarget, manifestPairs, signalExports } from './catalog.mjs'

const here = resolve(import.meta.dirname, '..')
if (!process.env.TOTEMUI_UPSTREAM) {
  console.error('Set TOTEMUI_UPSTREAM to the root of a TOTEMui checkout with its dependencies installed.')
  process.exit(2)
}
const upstream = join(resolve(process.env.TOTEMUI_UPSTREAM), 'packages/svelte')
const shots = join(here, '.screenshots/parity')
const only = process.env.PARITY_ONLY

/**
 * The only accepted differences: text and links that name the framework or its package. Each rule
 * rewrites upstream's line to the port's, so anything else in the same line still fails. `pre`
 * blocks hold framework code; their contents are skipped and their box is blanked in screenshots.
 */
const allowed = [
  { from: 'data-lang="svelte"', to: 'data-lang="tsx"', why: 'README code block' },
  { from: 'for Svelte 5,', to: 'for React 19,', why: 'README introduction' },
  { from: 'It needs Svelte 5.9 or later', to: 'It needs React 19 or later', why: 'README peer dependency' },
  { from: 'bind them to your state', to: 'connect them to your state', why: 'README, since React has no bindings' },
  { from: 'https://github.com/iltimasd/totemui', to: 'https://github.com/Mario-SO/totemui-react', why: 'repository link' }
]
// The port's landing page has one paragraph of its own, which credits the original.
const credit = 'article > p.note:has(a[href="https://github.com/iltimasd/totemui"])'

/** Stop time and randomness. `advance(frames)` then runs the page's own timers at 60 Hz. Runs in the page. */
function freeze() {
  let now = 0, handle = 0
  const start = Date.parse('2026-12-19T13:04:32Z')
  const frame = requestAnimationFrame.bind(window), sleep = setTimeout.bind(window)
  const frames = new Map(), intervals = new Map()
  Math.random = () => 0.5
  window.Date = class extends Date {
    constructor(...args) { super(...(args.length ? args : [start + now])) }
    static now() { return start + now }
  }
  Object.defineProperty(performance, 'now', { value: () => now })
  window.requestAnimationFrame = run => { frames.set(++handle, run); return handle }
  window.cancelAnimationFrame = id => { frames.delete(id) }
  window.setInterval = (run, every) => { intervals.set(++handle, { run, every, next: now + every }); return handle }
  window.clearInterval = id => { intervals.delete(id) }
  window.parity = {
    // Two real frames: enough for effects, layout and observers to finish.
    async settle() {
      for (let i = 0; i < 2; i++) await new Promise(resolve => frame(() => sleep(resolve)))
    },
    async advance(count) {
      for (let i = 0; i < count; i++) {
        now += 1000 / 60
        for (const timer of intervals.values()) while (timer.next <= now) { timer.next += timer.every; timer.run() }
        const due = [...frames.values()]
        frames.clear()
        for (const run of due) run(now)
        await new Promise(resolve => sleep(resolve))
      }
      await window.parity.settle()
    }
  }
}

/** One line per element and text run. Runs in the page. */
function serialize(node, credit) {
  const lines = []
  // Scope and hash classes differ by design; every other class must match.
  const names = el => [...el.classList].filter(name => !/^(svelte-|(tt|demo|test)-[A-Z])/.test(name)).sort().join(' ')
  function style(el) {
    return [...el.style].map(name => `${name}:${el.style.getPropertyValue(name).trim()}`).sort().join(';')
  }
  // Whitespace shows only where it meets text or inline boxes in inline flow.
  const inline = el => el && !/absolute|fixed/.test(getComputedStyle(el).position) && /^inline/.test(getComputedStyle(el).display)
  function visit(el, depth, owner) {
    if (el.localName === 'script' || el.matches(credit)) return
    owner = el.dataset?.totem ?? owner
    const attributes = []
    const control = el.matches('input, textarea, select')
    for (const { name, value } of el.attributes) {
      // The frameworks reflect live control state differently, so read the properties below.
      if (name === 'class' || name === 'style' || control && (name === 'value' || name === 'checked')) continue
      attributes.push(`${name}=${JSON.stringify(value)}`)
    }
    if (names(el)) attributes.push(`class=${JSON.stringify(names(el))}`)
    if (el.style?.length) attributes.push(`style=${JSON.stringify(style(el))}`)
    if (control) attributes.push(`.value=${JSON.stringify(el.value)}`)
    if (control && 'checked' in el) attributes.push(`.checked=${el.checked}`)
    if (el === document.activeElement && el !== document.body) attributes.push('.focused')
    lines.push({ depth, owner, text: `<${el.localName} ${attributes.sort().join(' ')}>` })
    if (el.localName === 'pre') return
    const flows = el.checkVisibility() && !/flex|grid/.test(getComputedStyle(el).display) && el.namespaceURI.endsWith('xhtml')
    let text = '', before = null
    const flush = after => {
      let run = text.replace(/\s+/g, ' ')
      text = ''
      if (!flows || !run.trim() && !(inline(before) && inline(after))) run = run.trim()
      if (!inline(before)) run = run.trimStart()
      if (!inline(after)) run = run.trimEnd()
      if (run) lines.push({ depth: depth + 1, owner, text: JSON.stringify(run) })
    }
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) text += child.data
      else if (child.nodeType === Node.ELEMENT_NODE) { flush(child); visit(child, depth + 1, owner); before = child }
    }
    flush(null)
  }
  visit(node, 0, '')
  return lines
}

/** Give allowed text the same pixels on both sides. Only ever run on a page about to be replaced. */
function neutralize([rules, credit]) {
  document.querySelector(credit)?.remove()
  for (const pre of document.querySelectorAll('pre')) {
    const cover = document.createElement('div')
    cover.style.height = '100px'
    pre.replaceWith(cover)
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    for (const { from, to } of rules) {
      if (walker.currentNode.data.includes(from)) walker.currentNode.data = walker.currentNode.data.replace(from, to)
    }
  }
}

function comparePixels([a, b]) {
  const load = async data => createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob())
  const read = image => {
    const canvas = new OffscreenCanvas(image.width, image.height)
    const context = canvas.getContext('2d', { willReadFrequently: true })
    context.drawImage(image, 0, 0)
    return context.getImageData(0, 0, image.width, image.height)
  }
  return Promise.all([load(a), load(b)]).then(images => {
    const [one, two] = images.map(read)
    const size = [one, two].map(({ width, height }) => width + 'x' + height)
    if (size[0] !== size[1]) return { pixels: Infinity, detail: 'size ' + size.join(' became ') }
    let pixels = 0, left = Infinity, top = Infinity, right = -1, bottom = -1
    const words = [one, two].map(({ data }) => new Uint32Array(data.buffer))
    for (let i = 0; i < words[0].length; i++) {
      if (words[0][i] === words[1][i]) continue
      const x = i % one.width, y = Math.floor(i / one.width)
      pixels++
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y)
    }
    return { pixels, detail: pixels ? `inside ${left},${top} to ${right},${bottom}` : '' }
  })
}

const servers = []
async function serve(root) {
  // Upstream runs on its own Vite, whose major version may differ.
  const vite = root === here ? { createServer }
    : await import(pathToFileURL(createRequire(join(root, 'package.json')).resolve('vite')).href)
  const server = await vite.createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } })
  servers.push(server)
  await server.listen()
  return server.resolvedUrls.local[0]
}

const table = []
const accepted = new Map()
let failures = 0, blank

function compareTrees(name, [theirs, ours]) {
  const problems = []
  for (let i = 0; i < Math.max(theirs.length, ours.length); i++) {
    const a = theirs[i], b = ours[i]
    if (a && b && a.text === b.text && a.depth === b.depth) continue
    if (a && b && a.depth === b.depth) {
      const rule = allowed.find(({ from, to }) => a.text.includes(from) && a.text.replace(from, to) === b.text)
      if (rule) { accepted.set(rule, (accepted.get(rule) ?? 0) + 1); continue }
    }
    problems.push(`${(b ?? a).owner || 'page'}\n      upstream ${a?.text ?? '(nothing)'}\n      port     ${b?.text ?? '(nothing)'}`)
    // Everything after a structural difference is noise.
    if (!a || !b || a.depth !== b.depth || a.text.split(' ')[0] !== b.text.split(' ')[0]) break
  }
  return problems
}

function families(tree) {
  return new Set(tree.map(line => line.owner).filter(Boolean))
}
const covered = new Set()
const retaken = []

/** Move the page to a layer of its own and back, so the next picture is rasterized afresh. */
async function repaint(page) {
  await page.evaluate(async () => {
    const { style } = document.body
    style.willChange = 'transform'
    await window.parity.settle()
    style.willChange = ''
    await window.parity.settle()
  })
}

/**
 * Compare what `locate` finds on each page. The picture shows the same element, or the `full` page
 * or the current `view` of it. `alter` may change the pages before the screenshot.
 */
async function check(group, name, pages, locate = page => page.locator('body'), { full, view, alter } = {}) {
  const trees = await Promise.all(pages.map(page => locate(page).evaluate(serialize, credit)))
  for (const family of families(trees[0])) covered.add(family)
  const problems = compareTrees(name, trees)
  if (alter) await Promise.all(pages.map(alter))
  const shoot = page => full || view ? page.screenshot({ fullPage: full, animations: 'disabled' })
    : locate(page).screenshot({ animations: 'disabled' })
  let images, pixels = 0, detail = ''
  // Chromium does not always rasterize a rotated image the same way: upstream compared with itself
  // differs now and then too. A real difference is still there in every new picture.
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await Promise.all(pages.map(repaint))
    images = []
    for (const page of pages) images.push(await shoot(page))
    ;({ pixels, detail } = images[0].equals(images[1]) ? { pixels: 0, detail: '' }
      : await blank.evaluate(comparePixels, images.map(image => image.toString('base64'))))
    if (!pixels) {
      if (attempt) retaken.push(`${group} / ${name}`)
      break
    }
  }
  if (pixels) {
    problems.push(`${pixels} pixels differ ${detail}`)
    const file = `${group}-${name}`.replace(/[^\w=-]+/g, '_')
    for (const [i, side] of ['upstream', 'port'].entries()) writeFileSync(join(shots, `${file}-${side}.png`), images[i])
  }
  let row = table.find(row => row.group === group)
  if (!row) table.push(row = { group, compared: 0, elements: 0, 'DOM differences': 0, 'pixel differences': 0 })
  row.compared++
  row.elements += trees[0].length
  row['DOM differences'] += problems.length - (pixels ? 1 : 0)
  row['pixel differences'] += pixels
  if (problems.length) {
    failures++
    console.log(`  ${group} / ${name}\n    ${problems.slice(0, 6).join('\n    ')}`)
  }
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(image => image.decode().catch(() => {})))
    await window.parity.settle()
  })
}

async function open(browser, roots, path, viewport, reducedMotion = 'reduce') {
  const pages = await Promise.all(roots.map(async root => {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion, timezoneId: 'UTC' })
    page.setDefaultTimeout(8000)
    page.on('pageerror', error => { failures++; console.log(`  ${root}${path}: ${error.message}`) })
    await page.addInitScript(freeze)
    await page.goto(root + path, { waitUntil: 'networkidle' })
    await settle(page)
    // The first scroll to the hash races the font swap. Repeat it on the final layout.
    await page.evaluate(() => dispatchEvent(new HashChangeEvent('hashchange')))
    await settle(page)
    return page
  }))
  return Object.assign(pages, { close: () => Promise.all(pages.map(page => page.close())) })
}

/** Repeat an action on both sides, one page at a time so focus and hover stay put. */
async function both(pages, action) {
  for (const page of pages) await action(page)
  for (const page of pages) await settle(page)
}

let browser
const paths = {
  landing: '', catalog: '#catalog', recipes: '#recipes', position: '#position', instrument: '#instrument',
  parallax: '#parallax', board: '?example=board'
}
const steps = {
  async routes(roots) {
    for (const width of [1440, 768, 390]) {
      for (const [name, path] of Object.entries(paths)) {
        const pages = await open(browser, roots, path, { width, height: 900 })
        await check('routes', `${name} at ${width}`, pages, undefined, {
          full: true, alter: name === 'landing' ? page => page.evaluate(neutralize, [allowed, credit]) : undefined
        })
        const titles = await Promise.all(pages.map(page => page.title()))
        assert.equal(titles[1], titles[0], name + ' document title')
        await pages.close()
      }
    }
  },

  async motion(roots) {
    // Run both sides through the same frames, four seconds in all.
    for (const [name, path] of [...Object.entries(paths), ['scope', '#component/scope'], ['fixtures', 'tests/']]) {
      const pages = await open(browser, roots, path, { width: 1440, height: 900 }, 'no-preference')
      if (name === 'fixtures') await both(pages, page => page.getByRole('button', { name: 'Run sweep' }).click())
      for (const frames of [1, 9, 50, 60, 120]) {
        await Promise.all(pages.map(page => page.evaluate(count => window.parity.advance(count), frames)))
        await check('motion', `${name} ${frames} frames on`, pages, undefined, {
          view: true, alter: name === 'landing' ? page => page.evaluate(neutralize, [allowed, credit]) : undefined
        })
      }
      await pages.close()
    }
  },

  async entries(roots) {
    const pages = await open(browser, roots, '#catalog', { width: 1280, height: 900 })
    const ids = await pages[0].locator('[data-catalog-entry]').evaluateAll(nodes => nodes.map(node => node.dataset.catalogEntry))
    assert.equal(ids.length, 46)
    await pages.close()
    for (const id of ids) {
      const pages = await open(browser, roots, '#component/' + id, { width: 1280, height: 900 })
      // The view, so the scroll position counts too.
      await check('deep links', id, pages, undefined, { view: true })
      await pages.close()
    }
  },

  async variants(roots) {
    const pages = await open(browser, roots, '#catalog', { width: 1280, height: 900 })
    for (const { family, variant, axes } of manifestPairs()) {
      const specimen = page => page.locator(`[data-catalog-specimen="${family}"]`)
      await both(pages, page => driveVariant(page, family, axes))
      if (axes.State === 'Active' && signalExports.includes(family)) {
        // The driver releases the control again. Hold it for the picture.
        await both(pages, async page => {
          const box = await liveTarget(specimen(page), family).boundingBox()
          await page.mouse.move(box.x + Math.min(12, box.width / 2), box.y + box.height / 2)
          await page.mouse.down()
        })
      }
      await check('variants', `${family} ${variant}`, pages, specimen)
      if (axes.State === 'Active') await both(pages, page => page.mouse.up())
    }
    await pages.close()
  },

  async options(roots) {
    // Every toggle in every specimen, on top of the defaults, then the settings each one reveals.
    const pages = await open(browser, roots, '#catalog', { width: 1280, height: 900 })
    for (const family of Object.keys(familyIds)) {
      const section = page => page.locator(`[data-catalog-specimen="${family}"]`)
      await both(pages, async page => {
        const more = section(page).getByRole('button', { name: 'Optionally maximal settings' })
        if (await more.count()) await more.click()
      })
      await check('options', family + ' settings', pages, section)
      const count = await section(pages[0]).locator('button[aria-pressed], [role=switch]').count()
      for (let i = 0; i < count; i++) {
        const toggle = page => section(page).locator('button[aria-pressed], [role=switch]').nth(i)
        if (!await toggle(pages[0]).count() || !await toggle(pages[0]).isEnabled()) continue
        const label = await toggle(pages[0]).evaluate(node => node.getAttribute('aria-label') ?? node.textContent.trim())
        await both(pages, page => toggle(page).click())
        await check('options', `${family} toggle ${label}`, pages, section)
      }
    }
    await pages.close()
  },

  async fixtures(roots) {
    const pages = await open(browser, roots, 'tests/', { width: 1440, height: 1350 })
    await check('fixtures', 'initial', pages, undefined, { full: true })
    const clicks = [
      '#out', '#mode', '#mode', '#details', '#extras', '#xy-set', '#xy-detail', '#xy-disable', '#sample', '#sample',
      'text=Readout detail', 'text=Clear selection', '#timeline [data-totem=Button] >> text=Extras',
      '#timeline [data-totem=Button] >> text=Capacity', '#timeline [data-totem=Button] >> text=Append',
      '#signals [data-totem=Button] >> text=FIRE', '#signals [data-totem=Button] >> text=HOST',
      '#study [data-totem=Button] >> text=DISABLE', '#study [data-totem=Button] >> text=MOUNT'
    ]
    for (const [i, target] of clicks.entries()) {
      await both(pages, page => page.locator(target).first().click())
      await check('fixtures', `${i + 1} after ${target}`, pages, undefined, { full: true })
    }
    await pages.close()
  },

  async landing(roots) {
    // Drive each control on the landing page once, comparing the section it lives in.
    const pages = await open(browser, roots, '', { width: 1440, height: 900 })
    for (const area of ['main > header', '.field', 'article', '#console-intercept', '#console-traffic', '#console-sequencer']) {
      const section = page => page.locator(area).first()
      if (!await section(pages[0]).count()) { failures++; console.log('  landing: no ' + area); continue }
      const controls = 'button:enabled, [role=slider], input:enabled'
      const count = await section(pages[0]).locator(controls).count()
      for (let i = 0; i < count; i++) {
        const control = page => section(page).locator(controls).nth(i)
        if (!await control(pages[0]).count() || !await control(pages[0]).isVisible()) continue
        const label = await control(pages[0]).evaluate(node => node.getAttribute('aria-label') ?? node.textContent.trim())
        await both(pages, async page => {
          const node = control(page)
          const text = await node.evaluate(el => el.matches('input:not([type=range], [type=radio], [type=checkbox])'))
          if (await node.evaluate(el => el.matches('button'))) await node.click()
          else await node.press(text ? 'End' : 'ArrowLeft')
          await page.mouse.move(0, 0)
        })
        const trees = await Promise.all(pages.map(page => section(page).evaluate(serialize, credit)))
        const problems = compareTrees(label, trees)
        let row = table.find(row => row.group === 'landing controls')
        if (!row) table.push(row = { group: 'landing controls', compared: 0, elements: 0, 'DOM differences': 0, 'pixel differences': 0 })
        row.compared++
        row.elements += trees[0].length
        row['DOM differences'] += problems.length
        if (problems.length) {
          failures++
          console.log(`  landing / ${area} ${i} ${label}\n    ${problems.slice(0, 6).join('\n    ')}`)
        }
      }
    }
    await check('landing controls', 'every control used once', pages, undefined, {
      full: true, alter: page => page.evaluate(neutralize, [allowed, credit])
    })
    await pages.close()
  }
}

try {
  rmSync(shots, { recursive: true, force: true })
  mkdirSync(shots, { recursive: true })
  const roots = [await serve(upstream), await serve(here)]
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
  blank = await browser.newPage()
  // Two lanes. Pages run on their own frozen clocks, so load does not affect the result.
  const lanes = [['variants', 'motion', 'landing'], ['entries', 'options', 'routes', 'fixtures']]
  assert.deepEqual(lanes.flat().sort(), Object.keys(steps).sort())
  await Promise.all(lanes.map(async lane => {
    for (const name of lane) {
      if (only && !name.includes(only)) continue
      console.log('Comparing ' + name)
      await steps[name](roots)
    }
  }))
  console.table(table)
  for (const [{ why, from, to }, count] of accepted) console.log(`Allowed ${count}×, ${why}: "${from}" is "${to}"`)
  if (retaken.length) console.log(`Matched only on a new picture (unstable Chromium rasterization): ${retaken.join(', ')}`)
  if (!only) {
    const missing = Object.keys(familyIds).filter(family => !covered.has(family))
    assert.deepEqual(missing, [], 'components never compared')
    console.log(`Compared all ${Object.keys(familyIds).length} components`)
  }
  console.log(failures ? `${failures} comparisons failed. Screenshots are in ${shots}` : 'The port matches upstream')
} finally {
  await browser?.close()
  await Promise.all(servers.map(server => server.close()))
}
process.exitCode = failures ? 1 : 0
