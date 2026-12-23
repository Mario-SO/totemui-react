import assert from 'node:assert/strict'

/** Tabs, trees, command menus, keys, envelopes, plots, alerts and dialogs. */
export async function checkWorkspace(browser, root) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(4000)
  const issues = []
  page.on('pageerror', error => issues.push(error.message))
  page.on('console', msg => { if (['error', 'warning'].includes(msg.type())) issues.push(msg.text()) })
  await page.goto(root + 'tests/workspace.html', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.load('11px "Departure Mono"'))
  const { mouse, keyboard } = page
  const log = () => page.locator('#log').textContent()
  const clear = () => page.locator('#clear').click()
  const focused = () => page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent)
  const totem = name => page.locator(`[data-totem="${name}"]`)
  const center = async node => { const b = await node.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2] }

  // Tabs: arrows skip a disabled tab and wrap, and the panel takes its tab's name.
  const tab = name => page.getByRole('tab', { name })
  await tab('A').press('ArrowRight')
  assert.equal(await page.getByRole('tabpanel', { name: 'C' }).textContent(), 'PANEL c')
  assert.equal(await tab('C').evaluate(n => n === document.activeElement), true)
  await keyboard.press('ArrowRight')
  assert.equal(await tab('A').getAttribute('aria-selected'), 'true')
  assert.equal(await page.locator('[role=tab][tabindex="0"]').count(), 1)

  // Tree: opens, walks in and out, and finds rows by letter.
  const rows = () => page.getByRole('treeitem').allTextContents()
  assert.deepEqual(await rows(), ['SRC', 'DOCS', 'README'])
  const item = name => page.getByRole('treeitem', { name })
  await item('SRC').focus()
  await keyboard.press('ArrowRight')
  assert.deepEqual(await rows(), ['SRC', 'LIB', 'APP', 'DOCS', 'README'])
  await keyboard.press('ArrowRight')
  await keyboard.press('ArrowRight')
  await keyboard.press('ArrowRight')
  assert.equal(await focused(), 'CORE')
  assert.equal(await item('CORE').getAttribute('aria-level'), '3')
  await keyboard.press('ArrowLeft')
  assert.equal(await focused(), 'LIB')
  await keyboard.press('r')
  assert.equal(await focused(), 'README')
  await keyboard.press('Enter')
  assert.equal(await log(), 'file readme')
  await item('SRC').click()
  assert.deepEqual(await rows(), ['SRC', 'DOCS', 'README'])
  assert.equal(await item('SRC').getAttribute('aria-selected'), 'true')
  assert.equal(await page.locator('[role=treeitem][tabindex="0"]').count(), 1)

  // Command menu: ranks whole words over scattered letters, and skips what is disabled.
  await clear()
  const input = page.getByRole('combobox', { name: 'Run' })
  const options = () => page.getByRole('option').allTextContents()
  assert.deepEqual(await options(), ['OPEN FILE', 'REOPEN', 'RUN TESTS', 'PEN TOOL'])
  await input.fill('pen')
  assert.deepEqual(await options(), ['PEN TOOL', 'OPEN FILE', 'REOPEN'])
  await input.press('ArrowDown')
  await input.press('ArrowDown')
  assert.equal(await page.locator('[role=option][aria-selected=true]').textContent(), 'PEN TOOL', 'wraps past the disabled row')
  await input.fill('check')
  await input.press('Enter')
  assert.equal(await log(), 'ran run')
  assert.equal(await input.inputValue(), '')
  await input.fill('zzz')
  assert.equal(await totem('CommandMenu').getByRole('status').textContent(), 'NO MATCH')
  await input.fill('')
  await page.getByRole('option', { name: 'REOPEN' }).click({ force: true })
  assert.equal(await log(), 'ran run')
  const list = totem('CommandMenu').locator('[data-part=list]')
  for (let i = 0; i < 2; i++) await input.press('ArrowDown')
  assert.ok(await list.evaluate(node => node.scrollTop > 0), 'the current row scrolls into view')
  assert.equal(await page.evaluate(() => scrollY), 0)

  // Piano: black ends bring in their neighbors, a drag slides between keys, and nothing is left sounding.
  await clear()
  const key = name => page.getByRole('button', { name, exact: true })
  assert.equal(await totem('Piano').getByRole('button').count(), 12)
  assert.equal(await key('E4').getAttribute('aria-pressed'), 'true')
  const low = async name => { const b = await key(name).boundingBox(); return [b.x + b.width / 2, b.y + b.height - 6] }
  await mouse.move(...await low('C4'))
  await mouse.down()
  await mouse.move(...await low('D4'))
  await mouse.move(10, 900)
  await mouse.up()
  assert.equal(await log(), 'on 60 pointer,off 60,on 62 pointer,off 62')
  await clear()
  await key('D4').focus()
  await keyboard.press('ArrowRight')
  await keyboard.down('Space')
  await keyboard.down('Space')
  assert.equal(await log(), 'on 63 keyboard')
  await page.locator('#lock').evaluate(node => node.click())
  await page.waitForFunction(() => document.querySelector('#log').textContent.endsWith('off 63'))
  await keyboard.up('Space')
  assert.equal(await log(), 'on 63 keyboard,off 63')
  assert.equal(await page.getByRole('tree').getAttribute('aria-disabled'), 'true')
  await page.locator('#lock').click()

  // Envelope: one handle carries decay and sustain, Escape cancels, and keys move by percent of travel.
  await clear()
  const amp = name => page.getByRole('slider', { name: 'Amp ' + name })
  assert.equal(await amp('attack').getAttribute('aria-valuetext'), '500 ms')
  const [dx, dy] = await center(amp('decay'))
  await mouse.move(dx, dy)
  await mouse.down()
  await mouse.move(dx + 10, dy - 20)
  await mouse.up()
  assert.equal(await log(), 'env 0.5/0.98/0.75/0.5 pointer')
  const [ax, ay] = await center(amp('attack'))
  await mouse.move(ax, ay)
  await mouse.down()
  await mouse.move(ax + 20, ay)
  await keyboard.press('Escape')
  await mouse.up()
  assert.equal(await amp('attack').getAttribute('aria-valuetext'), '500 ms')
  await clear()
  await amp('sustain').press('ArrowRight')
  assert.equal(await log(), 'env 0.5/0.98/0.76/0.5 keyboard')

  // Chart: the pointer and the arrows read the same samples.
  const chart = page.getByRole('slider', { name: 'Load' })
  assert.equal(await chart.getAttribute('aria-valuetext'), 'X 0, Y 0')
  const plot = await chart.boundingBox()
  await mouse.move(plot.x + 51, plot.y + 20)
  assert.equal(await chart.getAttribute('aria-valuetext'), 'X 100, Y no data')
  await mouse.move(0, 0)
  assert.equal(await chart.getAttribute('aria-valuetext'), 'X 0, Y 0')
  await chart.press('Home')
  assert.equal(await chart.getAttribute('aria-valuetext'), 'X 0, Y 100')

  // Waveform: a single loud sample out of a thousand still shows.
  assert.match(await totem('Waveform').locator('[data-part=rest]').getAttribute('d'), /M50 0h1V21/)
  assert.deepEqual(await totem('Heatmap').locator('td[data-part=cell]').evaluateAll(cells => cells.map(cell => [cell.dataset.shade, cell.textContent])),
    [['0', '0'], ['1', '1'], ['3', '50'], ['4', '100'], [undefined, 'No data']])

  await page.getByRole('alert').getByRole('button', { name: 'Dismiss LOST SYNC' }).click()
  assert.equal(await page.getByRole('alert').count(), 0)

  // Dialog: takes focus, closes three ways, and gives focus back.
  await clear()
  const dialog = page.getByRole('dialog', { name: 'ERASE' })
  const closes = [
    () => keyboard.press('Escape'), () => mouse.click(5, 5), () => dialog.getByRole('button', { name: 'Close' }).click()
  ]
  for (const close of closes) {
    await page.locator('#ask').click()
    await dialog.waitFor()
    assert.ok(await dialog.evaluate(node => node.contains(document.activeElement)))
    await mouse.click(...await center(dialog.getByRole('textbox')))
    await close()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await page.evaluate(() => document.activeElement.id), 'ask')
  }
  assert.equal(await log(), 'dialog false,dialog false,dialog false')
  await page.locator('#ask').click()
  await dialog.getByRole('button', { name: 'YES' }).click()
  await dialog.waitFor({ state: 'hidden' })

  assert.deepEqual(issues, [])
  await page.close()
  console.log('Tabs, tree, command menu, piano, envelope, plots, alert and dialog passed')
}
