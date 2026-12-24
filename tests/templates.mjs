import assert from 'node:assert/strict'
import { AxeBuilder } from '@axe-core/playwright'
import { inTemplates } from './landing.mjs'

const ids = ['monitor', 'synth', 'agent', 'launch']

/** Every template loads, works, fits a phone, passes axe and shows its source. */
export async function checkTemplates(browser, root) {
  async function visit(hash, options, run) {
    const context = await browser.newContext(options)
    const page = await context.newPage()
    page.setDefaultTimeout(10000)
    page.setDefaultNavigationTimeout(30000)
    const issues = []
    page.on('pageerror', error => issues.push(error.message))
    page.on('console', msg => { if (['error', 'warning'].includes(msg.type())) issues.push(msg.text()) })
    await page.goto(root + hash, { waitUntil: 'networkidle' })
    await page.locator('.tpl').waitFor()
    await run(page)
    assert.deepEqual(issues, [], hash)
    await context.close()
  }
  const still = { reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } }
  const button = (page, name) => page.getByRole('button', { name, exact: true })

  await visit('#templates', still, async page => {
    // Tabs deep-link, Back returns, and the code view offers all three files.
    assert.equal(await page.getByRole('region', { name: 'Service monitor' }).count(), 1)
    await page.getByRole('tab', { name: 'LAUNCH' }).click()
    assert.equal(new URL(page.url()).hash, '#template/launch')
    await page.getByRole('region', { name: 'Launch control' }).waitFor()
    await page.goBack()
    await page.getByRole('region', { name: 'Service monitor' }).waitFor()
    await page.getByRole('radio', { name: 'CODE' }).click()
    for (const [file, text] of [['Monitor.tsx', 'export default function Monitor'], ['hooks.ts', 'export function useTicker'], ['layout.css', '.tpl-grid']]) {
      await page.getByRole('tab', { name: file }).click()
      await page.locator('pre', { hasText: text }).waitFor()
    }
    await page.getByRole('link', { name: 'TOTEMui home' }).click()
    await page.locator('.consoles').waitFor()
    await page.locator('main nav').getByRole('link', { name: 'TEMPLATES' }).click()
    await page.locator('.tpl').waitFor()
  })

  const used = new Set()
  const visits = [
    () => visit('#template/monitor', still, async page => {
      await page.keyboard.press('ControlOrMeta+k')
      const menu = page.getByRole('combobox', { name: 'Commands' })
      await menu.waitFor()
      used.add('CommandMenu')
      assert.equal(await menu.evaluate(node => node === document.activeElement), true)
      await page.keyboard.type('cache')
      await page.keyboard.press('Enter')
      assert.equal(await page.getByRole('treeitem', { name: 'CACHE' }).getAttribute('aria-selected'), 'true')
      await button(page, 'RESTART').click()
      await page.getByRole('dialog', { name: 'RESTART CACHE' }).getByRole('button', { name: 'RESTART' }).click()
      await page.getByRole('log').getByText('RESTARTING').waitFor()
      const [load, latency] = ['Load', 'Latency'].map(name => page.getByRole('slider', { name }))
      await load.press('Home')
      assert.equal(await latency.getAttribute('aria-valuenow'), '0', 'the charts share a cursor')
      await page.getByRole('tab', { name: 'MAP' }).click()
      const dial = page.getByRole('slider', { name: 'Edge locations region' })
      await dial.press('End')
      assert.equal(await dial.getAttribute('aria-valuetext'), 'Japan')
      assert.equal(await page.getByRole('button', { name: 'Select JPN' }).getAttribute('aria-pressed'), 'true', 'the dial and the table share a region')
      used.add('Globe')
      await page.getByRole('tab', { name: 'RULES' }).click()
      await button(page, 'SAVE RULE').click()
      await page.getByRole('log').getByText('LOAD ABOVE 85% FOR 5 MIN ON').waitFor()
    }),
    () => visit('#template/synth', { viewport: still.viewport }, async page => {
      const level = page.getByRole('meter', { name: 'Output' })
      const loud = () => page.waitForFunction(() => Number(document.querySelector('[role=meter][aria-label=Output]')?.getAttribute('aria-valuenow')
        ?? document.querySelector('meter[aria-label=Output]')?.value) > 5)
      const quiet = () => page.waitForFunction(() => Number(document.querySelector('[role=meter][aria-label=Output]')?.getAttribute('aria-valuenow')
        ?? document.querySelector('meter[aria-label=Output]')?.value) < 1)
      assert.equal(await level.count(), 1)
      await button(page, 'C4').focus()
      await page.keyboard.down('a')
      assert.equal(await button(page, 'C4').getAttribute('aria-pressed'), 'true')
      await loud()
      await page.keyboard.up('a')
      assert.equal(await button(page, 'C4').getAttribute('aria-pressed'), 'false')
      await quiet()
      await button(page, 'Play').click()
      await loud()
      await button(page, 'Stop').click()
      await quiet()
    }),
    () => visit('#template/agent', still, async page => {
      await button(page, 'ALLOW').click()
      await page.getByText('42 TESTS PASSED').waitFor()
      await page.getByRole('textbox', { name: 'Message' }).fill('Add a test')
      await page.keyboard.press('Enter')
      await page.getByRole('region', { name: 'Conversation' }).getByText('This page has no model behind it').waitFor()
    }),
    () => visit('#template/launch', { viewport: still.viewport }, async page => {
      assert.equal(await button(page, 'RESUME COUNT').isDisabled(), true)
      await button(page, 'ALL GO').click()
      await button(page, 'RESUME COUNT').click()
      await page.getByRole('log').getByText('INTERNAL POWER').waitFor()
      await page.getByRole('switch', { name: 'WEATHER' }).click()
      await page.getByText('WAITING ON WEATHER').waitFor()
      await button(page, 'ABORT').click()
      await page.getByRole('dialog').getByRole('button', { name: 'ABORT' }).click()
      await page.getByText('Recycle to start a new count.').waitFor()
    }),
    ...ids.flatMap(id => [1280, 390, 320].map(width => () => visit('#template/' + id, { ...still, viewport: { width, height: 900 } }, async page => {
      for (const name of await page.locator('.tpl [data-totem]').evaluateAll(nodes => nodes.map(node => node.dataset.totem))) used.add(name)
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.ok(wide <= 0, `${id} overflows by ${wide} at ${width}`)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      assert.deepEqual(violations.flatMap(({ id, nodes }) => nodes.map(node => id + ' ' + node.target)), [], id + ' at ' + width)
    })))
  ]
  // A few pages at a time: a CI machine cannot load them all at once.
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let next; (next = visits.shift());) await next()
  }))
  assert.deepEqual(inTemplates.filter(name => !used.has(name)), [], 'every newer component has a place in a template')
  console.log('Templates load, work, fit, pass axe and show their source')
}
