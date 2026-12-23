import assert from 'node:assert/strict'

export async function checkGestures(page) {
  const main = page.locator('#main')
  const vertical = page.locator('#vertical')
  const decimal = page.locator('#decimal')
  const disabled = page.locator('#disabled')
  const number = async control => Number(await control.inputValue())
  const output = async id => (await page.locator(id).textContent()).trim()
  const key = page.keyboard
  const mouse = page.mouse

  async function expectEdit(value, commits, last) {
    assert.equal(await number(main), value, 'native setting')
    assert.equal(await output('#change'), String(value), 'bound setting')
    assert.equal(await output('#commit'), String(commits), 'completed changes')
    if (last !== undefined) assert.equal(await output('#last'), String(last), 'last commit')
  }

  async function point(control, fraction, upright = false) {
    await control.scrollIntoViewIfNeeded()
    const box = await control.boundingBox()
    assert.ok(box, 'range is visible')
    return [
      box.x + (upright ? box.width / 2 : 0.5 + fraction * (box.width - 1)),
      box.y + (upright ? 0.5 + (1 - fraction) * (box.height - 1) : box.height / 2)
    ]
  }

  await expectEdit(70, 0)
  await main.focus()
  assert.ok(await main.evaluate(input => input.matches(':focus')))
  await key.down('ArrowRight')
  await key.down('ArrowRight')
  await expectEdit(72, 0)
  await key.up('ArrowRight')
  await expectEdit(72, 1, 72)

  await key.down('ArrowLeft')
  await expectEdit(71, 1, 72)
  await key.press('Escape')
  await key.up('ArrowLeft')
  await expectEdit(72, 1, 72)

  await key.down('Home')
  await expectEdit(0, 1, 72)
  await main.blur()
  await key.up('Home')
  await expectEdit(0, 2, 0)
  await main.press('Home')
  await expectEdit(0, 2, 0)
  await main.press('End')
  await expectEdit(100, 3, 100)

  // Release outside the rail so a missing release cannot leave the next edit active.
  const [right, y] = await point(main, 1)
  const [left] = await point(main, 0)
  await mouse.move(right, y)
  await mouse.down()
  await mouse.move(left + 90, y, { steps: 5 })
  await expectEdit(50, 3, 100)
  await mouse.move(right + 30, y + 30, { steps: 5 })
  await mouse.move(left + 45, y + 30, { steps: 5 })
  await mouse.up()
  await expectEdit(25, 4, 25)

  // Playwright cannot cancel a mouse pointer. Capture its actual ID and inject only cancel.
  await main.evaluate(input => {
    input.addEventListener('pointerdown', event => {
      input.dataset.testPointer = String(event.pointerId)
    }, { once: true })
  })
  await mouse.move(left + 45, y)
  await mouse.down()
  await mouse.move(left + 135, y, { steps: 4 })
  await expectEdit(75, 4, 25)
  await main.evaluate(input => {
    const pointerId = Number(input.dataset.testPointer)
    delete input.dataset.testPointer
    input.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId, pointerType: 'mouse' }))
  })
  await mouse.up()
  await expectEdit(25, 4, 25)

  await main.evaluate(input => input.form.reset())
  await expectEdit(70, 4, 25)

  assert.equal(await number(vertical), 70)
  await vertical.press('ArrowUp')
  assert.equal(await number(vertical), 71)
  await vertical.press('ArrowDown')
  assert.equal(await number(vertical), 70)
  await mouse.click(...await point(vertical, 0.25, true))
  assert.equal(await number(vertical), 25, 'bottom quarter')
  await mouse.click(...await point(vertical, 0.75, true))
  assert.equal(await number(vertical), 75, 'top quarter')

  await decimal.press('Home')
  assert.equal(await number(decimal), -1)
  for (let i = 1; i <= 20; i++) {
    await decimal.press('ArrowRight')
    assert.equal(await number(decimal), (i - 10) / 10, 'decimal step ' + i)
  }
  await decimal.press('ArrowRight')
  assert.equal(await number(decimal), 1)

  assert.ok(await disabled.isDisabled())
  const before = await number(disabled)
  await mouse.click(...await point(disabled, before > 50 ? 0.1 : 0.9))
  assert.equal(await number(disabled), before)
  assert.equal(await disabled.evaluate(input => input.matches(':focus')), false)
}
