import assert from 'node:assert/strict'

function rest(style) {
  return /translate\(0px, 0px\)/.test(style ?? '')
}

export async function checkParallax(browser, root) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1100 }, deviceScaleFactor: 1 })
  const issues = []
  page.on('pageerror', err => issues.push(err.message))
  page.on('console', msg => { if (['error', 'warning'].includes(msg.type())) issues.push(msg.text()) })
  try {
    await page.goto(root + '#parallax', { waitUntil: 'networkidle' })
    await page.locator('#parallax').waitFor()
    assert.equal(await page.locator('[data-parallax-copy]').count(), 3)

    const live = page.locator('[data-parallax-copy="live"]')
    const decor = page.locator('[data-parallax-copy="decor"]')
    const still = page.locator('[data-parallax-copy="still"]')

    assert.equal(await still.locator('[data-parallax-layer]').count(), 0)
    assert.equal(await decor.locator('[data-parallax-layer][aria-hidden="true"]').count(), 2)
    assert.equal(await live.locator('[data-parallax-layer][aria-hidden="true"]').count(), 2)
    assert.equal(await live.locator('[data-interactive="true"]').count(), 4)

    const liveFader = live.getByRole('slider', { name: 'Interactive channel gain' })
    const liveSwitch = live.getByRole('switch', { name: 'INTERACTIVE MONITOR' })
    await liveFader.waitFor()
    await liveSwitch.waitFor()
    assert.equal(await live.locator('[data-interactive="true"]').first().getAttribute('aria-hidden'), null)
    assert.equal(await live.locator('[data-interactive="true"]').first().evaluate(node => getComputedStyle(node).pointerEvents), 'auto')
    assert.equal(await decor.locator('[data-parallax-layer]').first().evaluate(node => getComputedStyle(node).pointerEvents), 'none')

    const liveGain = live.locator('[data-interactive="true"]').nth(0)
    const liveSpark = live.locator('[data-interactive="true"]').nth(1)
    const liveMonitor = live.locator('[data-interactive="true"]').nth(2)
    const liveMeter = live.locator('[data-interactive="true"]').nth(3)

    const box = await live.locator('.tt--parallax').boundingBox()
    await page.mouse.move(box.x + box.width - 6, box.y + 10)
    await page.waitForTimeout(250)
    const gainShift = await liveGain.getAttribute('style')
    const sparkShift = await liveSpark.getAttribute('style')
    const switchShift = await liveMonitor.getAttribute('style')
    const meterShift = await liveMeter.getAttribute('style')
    assert.notEqual(gainShift, sparkShift)
    assert.notEqual(gainShift, switchShift)
    assert.notEqual(sparkShift, meterShift)
    assert.match(gainShift, /translate\((-?\d+)px, (-?\d+)px\)/)

    const before = await liveFader.inputValue()
    const faderBox = await liveFader.boundingBox()
    await page.mouse.move(faderBox.x + faderBox.width * 0.7, faderBox.y + faderBox.height / 2)
    await page.mouse.down()
    const held = await liveGain.getAttribute('style')
    await page.mouse.move(faderBox.x + faderBox.width * 0.85, faderBox.y + faderBox.height / 2)
    await page.waitForTimeout(200)
    assert.equal(await liveGain.getAttribute('style'), held, 'held fader layer stays put during drag')
    const dragged = await liveFader.inputValue()
    assert.notEqual(dragged, before)
    await page.mouse.up()
    await liveFader.focus()
    await page.keyboard.press(dragged === '100' ? 'ArrowLeft' : 'ArrowRight')
    assert.notEqual(await liveFader.inputValue(), dragged)

    const checked = await liveSwitch.getAttribute('aria-checked')
    await liveSwitch.click()
    assert.notEqual(await liveSwitch.getAttribute('aria-checked'), checked)
    await liveSwitch.focus()
    await page.keyboard.press('Space')
    assert.equal(await liveSwitch.getAttribute('aria-checked'), checked)

    await page.mouse.move(0, 0)
    await page.waitForTimeout(80)
    assert.ok(rest(await liveGain.getAttribute('style')))

    await page.getByRole('radio', { name: 'LIVE', exact: true }).click()
    assert.equal(await page.locator('[data-parallax-copy]').count(), 1)
    await page.getByRole('radio', { name: 'COMPARE', exact: true }).click()
    assert.equal(await page.locator('[data-parallax-copy]').count(), 3)

    await page.goto(root + '#catalog', { waitUntil: 'networkidle' })
    await page.locator('[data-catalog-entry="pctx"]').waitFor()
    await page.locator('[data-catalog-entry="layer"]').waitFor()
    assert.equal(await page.locator('[data-catalog-stream="helper"]').count(), 3)
    assert.equal(await page.locator('[data-catalog-specimen="ParallaxContext"]').count(), 1)
    assert.equal(await page.locator('[data-catalog-specimen="Layer"]').count(), 1)
    await page.locator('[data-catalog-specimen="ParallaxContext"]').getByRole('link', { name: 'Open parallax trial' }).click()
    await page.locator('#parallax').waitFor()

    await page.goto(root + '#position', { waitUntil: 'networkidle' })
    await page.locator('#position').waitFor()
    await page.goto(root + '#instrument', { waitUntil: 'networkidle' })
    await page.locator('#instrument').waitFor()
    await page.goto(root + '?example=board', { waitUntil: 'networkidle' })
    await page.locator('#board').waitFor()
    assert.deepEqual(issues, [])
    console.log('Parallax trial interactive layers, drag hold, keyboard, and preserved routes passed')
  } finally {
    await page.close()
  }
}
