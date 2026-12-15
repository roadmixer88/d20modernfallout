import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { createAppServer } from '../apps/api/server.js'
import { sections } from '../apps/web/src/sample.js'

const { chromium } = createRequire(import.meta.url)('playwright')

async function check(browser, root, width) {
  const page = await browser.newPage({ viewport: { width, height: 768 }, colorScheme: 'dark' })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const appearance = page.getByRole('button', { name: /^Appearance:/ })
  const option = name => page.getByRole('menuitemradio', { name, exact: true })

  async function verify(name, dark) {
    await page.getByRole('button', { name: 'Appearance: ' + name, exact: true }).waitFor()
    const box = await appearance.boundingBox()
    assert(box.width >= 44 && box.height >= 44 && box.x >= 0 && box.x + box.width <= width)
    const colors = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement)
      return [style.backgroundColor, style.color]
    })
    assert.deepEqual(colors, dark ? ['rgb(33, 31, 25)', 'rgb(244, 232, 210)']
      : ['rgb(255, 246, 230)', 'rgb(33, 31, 25)'])
  }

  await page.goto(root)
  await verify('System', true)
  await appearance.press('Enter')
  assert.equal(await option('System').getAttribute('aria-checked'), 'true')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await verify('Light', false)
  assert(await appearance.evaluate(button => button === document.activeElement))
  await page.reload()
  await verify('Light', false)

  for (const [id, name] of Object.entries(sections)) {
    const picker = page.locator('#section')
    if (await picker.isVisible()) await picker.selectOption(id)
    else await page.locator('.tabs').getByRole('button', { name, exact: true }).click()
    await page.locator('#section-heading').filter({ hasText: name }).waitFor()
    await verify('Light', false)
    await appearance.click()
    await option('Dark').click()
    await verify('Dark', true)
    await appearance.click()
    await option('Light').click()
  }

  await page.locator('#create-character').click()
  await page.getByRole('heading', { name: 'Create a character' }).waitFor()
  await verify('Light', false)
  const dialog = page.getByRole('dialog', { name: 'Choose species' })
  async function checkDialog(background) {
    await page.getByRole('button', { name: 'Change species' }).click()
    await dialog.waitFor()
    assert.equal(await dialog.evaluate(node => getComputedStyle(node).backgroundColor), background)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
  }
  await checkDialog('rgb(245, 236, 217)')
  await appearance.click()
  await option('Dark').click()
  await checkDialog('rgb(42, 43, 33)')
  await page.getByRole('button', { name: 'Cancel creation' }).click()
  await verify('Dark', true)

  const opened = page.context().waitForEvent('page', { timeout: 8000 })
  await page.locator('.manual-link').click()
  const manual = await opened
  await manual.getByRole('button', { name: 'Appearance: Dark' }).click()
  await manual.getByRole('menuitemradio', { name: 'System' }).click()
  await verify('System', true)
  await manual.close()
  await page.reload()
  await verify('System', true)
  await page.emulateMedia({ colorScheme: 'light' })
  await verify('System', false)
  assert.deepEqual(errors, [])
  await page.close()
  console.log('Sheet appearance passed at ' + width + 'px')
}

const server = createAppServer()
server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const root = 'http://127.0.0.1:' + server.address().port
    for (const width of [1366, 320]) await check(browser, root, width)
  } finally {
    await browser.close()
  }
} finally {
  server.close()
}
