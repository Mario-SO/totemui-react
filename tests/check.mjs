import { checkLanding } from './landing.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { checkClock } from './clock.mjs'
import { checkGestures } from './gestures.mjs'
import { checkSignals } from './signals.mjs'
import { checkChannel } from './channel.mjs'
import { checkTimeline } from './timeline.mjs'
import { checkPosition } from './position.mjs'
import { checkReadouts, checkBoard } from './instrument.mjs'
import { checkOptions, checkEntries, checkNavigation } from './options.mjs'
import { checkCatalogOverflow, checkDeepLinks } from './catalog.mjs'
import { checkParallax } from './parallax.mjs'
import { checkControls } from './controls.mjs'
import { checkTemplates } from './templates.mjs'
import { checkWorkspace } from './workspace.mjs'
import { checkAccessibility } from './accessibility.mjs'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'

// Plain `npm run dev`: hot reloading wraps modules in code the other checks, which turn it off, never see.
async function checkDevServer(browser) {
  const server = await createServer({
    cacheDir: 'node_modules/.vite-check/dev-hot', logLevel: 'error', server: { port: 0, host: '127.0.0.1' }
  })
  try {
    await server.listen()
    const root = server.resolvedUrls.local[0]
    for (const [path, content] of [
      ['', '#console-intercept [data-totem=Fader]'], ['#catalog', '[data-catalog-specimen=Fader] [data-totem=Fader]'],
      ['tests/', '#bank [data-totem=Fader]']
    ]) {
      const page = await browser.newPage()
      const issues = []
      page.on('pageerror', err => issues.push(err.message))
      page.on('console', msg => { if (['error','warning'].includes(msg.type())) issues.push(msg.text()) })
      await page.goto(root + path, { waitUntil: 'networkidle' })
      assert.ok(await page.evaluate(async () => !!(await import('/@react-refresh')).default), 'hot reloading is on')
      assert.ok(await page.locator(content).count(), 'content at /' + path + ' ' + issues.join())
      assert.deepEqual(issues, [])
      await page.close()
    }
    console.log('Landing, catalog and fixtures render with hot reloading on')
  } finally { await server.close() }
}

// The fixtures share one page, and each step continues from the last.
async function checkFixtures(browser, root) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1350 }, deviceScaleFactor: 1 })
  page.setDefaultTimeout(4000)
  const issues = []
  page.on('pageerror', err => issues.push(err.message))
  page.on('console', msg => { if (['error','warning'].includes(msg.type())) issues.push(msg.text()) })
  await page.goto(root + 'tests/', {waitUntil: 'networkidle'})
  assert.ok(await page.evaluate(async () => (await document.fonts.load('11px "Departure Mono"')).length > 0))
  await checkGestures(page)
  console.log('Fader gestures passed')
  await checkSignals(page)
  await checkChannel(page)
  await checkTimeline(page)
  await checkPosition(page)
  await checkReadouts(page)
  await checkOptions(page)
  assert.deepEqual(issues, [])
  await page.close()
}

const checks = {
  dev: checkDevServer,
  landing: checkLanding,
  clock: async (browser, root) => {
    await checkClock(browser, root)
    console.log('Shared clock and catalog FPS passed')
  },
  parallax: checkParallax,
  fixtures: checkFixtures,
  controls: checkControls,
  workspace: checkWorkspace,
  templates: checkTemplates,
  accessibility: checkAccessibility,
  entries: checkEntries,
  links: checkDeepLinks,
  overflow: checkCatalogOverflow,
  desktop: (browser, root) => checkNavigation(browser, root, 1280),
  phone: (browser, root) => checkNavigation(browser, root, 390),
  narrow: (browser, root) => checkNavigation(browser, root, 320),
  board: checkBoard
}

const names = process.argv.slice(2)
if (names.length === 1) {
  const check = checks[names[0]]
  assert.ok(check, `Unknown check "${names[0]}". Choose from ${Object.keys(checks).join(', ')}`)
  // Each process has its own dependency cache, so servers starting together cannot disturb each other.
  const server = await createServer({
    cacheDir: `node_modules/.vite-check/${names[0]}`,
    logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false }
  })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
    const root = server.resolvedUrls.local[0]
    // Compile once before the clock starts, so a cold cache does not count against the checks' timeouts.
    const warm = await browser.newPage()
    for (const path of ['', '#catalog', 'tests/', 'tests/controls.html', 'tests/workspace.html']) await warm.goto(root + path, { waitUntil: 'networkidle', timeout: 60000 })
    await warm.close()
    await check(browser, root)
  } finally {
    await browser?.close()
    await server.close()
  }
} else {
  // The checks are independent. Give each its own process and browser, on up to half the cores.
  const queue = names.length ? names : Object.keys(checks)
  const failed = []
  async function work() {
    for (let name; (name = queue.shift());) {
      const start = performance.now()
      const { code, output } = await run(name)
      console.log(`${code ? 'FAIL' : 'pass'} ${name} (${((performance.now() - start) / 1000).toFixed(1)}s)\n${output}`)
      if (code) failed.push(name)
    }
  }
  await Promise.all(Array.from({ length: Math.max(2, Math.min(6, availableParallelism() >> 1)) }, work))
  if (failed.length) {
    console.error('Failed: ' + failed.join(', '))
    process.exitCode = 1
  }
}

function run(name) {
  return new Promise(done => {
    const child = spawn(process.execPath, [import.meta.filename, name])
    let output = ''
    child.stdout.on('data', data => { output += data })
    child.stderr.on('data', data => { output += data })
    child.on('close', code => done({ code, output }))
  })
}
