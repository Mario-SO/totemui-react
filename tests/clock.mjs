import assert from 'node:assert/strict'

export async function checkClock(browser, root) {
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  try {
    await page.goto(root + '#component/scope', { waitUntil: 'networkidle' })
    const fps = page.getByLabel('Catalog motion FPS', { exact: true })
    const local = page.getByLabel('Motion FPS', { exact: true })
    assert.equal(await fps.inputValue(), '15')
    await local.selectOption('8')
    assert.equal(await fps.inputValue(), '8')
    const sweep = page.locator('#component-scope [data-part=sweep]')
    await sweep.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => document.querySelector('#component-scope [data-part=sweep]').style.transform !== 'rotate(0deg)')
    await fps.selectOption('60')
    assert.equal(await local.inputValue(), '60')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForTimeout(100)
    const frozen = await sweep.getAttribute('style')
    await page.waitForTimeout(200)
    assert.equal(await sweep.getAttribute('style'), frozen)
    await page.getByLabel('Reset catalog', { exact:true }).click()
    assert.equal(await fps.inputValue(), '15')

    // Drive a separate clock at a deterministic 120 Hz, including a hidden interval.
    const result = await page.evaluate(async () => {
      const { createClock, FPS_CHOICES } = await import('/src/lib/clock.ts')
      let now = 0, handle = 0, hidden = false
      const queue = new Map()
      Object.defineProperty(performance, 'now', { value: () => now })
      Object.defineProperty(document, 'hidden', { get: () => hidden })
      window.requestAnimationFrame = fn => { queue.set(++handle, fn); return handle }
      window.cancelAnimationFrame = id => queue.delete(id)
      const clock = createClock()
      let motion = 0, readings = 0, elapsed = 0
      const stop = clock.subscribe('motion', dt => { motion++; elapsed += dt })
      const detach = clock.subscribe('readout', () => readings++)
      const samples = []
      for (const rate of FPS_CHOICES) {
        clock.fps = rate
        motion = readings = elapsed = 0
        const start = now
        for (let i = 1; i <= 120; i++) {
          now = start + i * 1000 / 120
          const tasks = [...queue.values()]
          queue.clear()
          tasks.forEach(fn => fn(now))
        }
        samples.push([motion, readings, Math.round(elapsed), queue.size])
      }
      hidden = true
      document.dispatchEvent(new Event('visibilitychange'))
      const paused = queue.size
      now += 30000
      hidden = false
      document.dispatchEvent(new Event('visibilitychange'))
      const tasks = [...queue.values()]
      queue.clear()
      tasks.forEach(fn => fn(now + 17))
      stop()
      detach()
      return { samples, paused, elapsed: Math.round(elapsed), remaining: queue.size }
    })
    assert.deepEqual(result, {
      samples: [8,12,15,24,30,60].map(rate => [rate,4,1000,1]),
      paused: 0, elapsed: 1017, remaining: 0
    })
  } finally {
    await page.close()
  }
}
