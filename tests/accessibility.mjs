import assert from 'node:assert/strict'
import { AxeBuilder } from '@axe-core/playwright'

/** axe over the landing page, the catalog and the fixtures. */
export async function checkAccessibility(browser, root) {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } })
  const found = await Promise.all(['', '#catalog', '#recipes', 'tests/controls.html', 'tests/workspace.html'].map(async path => {
    const page = await context.newPage()
    await page.goto(root + path, { waitUntil: 'networkidle' })
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    await page.close()
    return violations.flatMap(({ id, help, nodes }) => nodes.map(node => `${path || '/'} ${id}: ${help}\n    ${node.target}\n    ${node.html.slice(0, 160)}`))
  }))
  await context.close()
  assert.equal(found.flat().length, 0, '\n' + found.flat().join('\n'))
  console.log('No WCAG A or AA violations on the landing page, catalog, recipes and fixtures')
}
