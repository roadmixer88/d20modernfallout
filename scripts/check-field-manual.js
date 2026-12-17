import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)('playwright')
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 4199 } })
const root = server.resolvedUrls.local[0]
const manual = root + 'compendium/'

// Instrument only the browser under test. Typing measures synchronous input
// handling through DOM replacement, without Playwright waits or paint.
function observeSearch() {
  const stats = window.searchStats = { inputMs: [] }
  const parse = JSON.parse
  JSON.parse = function (text, ...args) {
    const start = performance.now()
    const result = parse(text, ...args)
    const elapsed = performance.now() - start
    if (text === document.getElementById('rule-index')?.textContent) {
      stats.parseMs = elapsed
      stats.headings = result.reduce((count, entry) => count + entry[2].length, 0)
      JSON.parse = parse
    }
    return result
  }
  let start
  document.addEventListener('input', () => { start = performance.now() }, true)
  document.addEventListener('input', () => stats.inputMs.push(performance.now() - start))
}

// Read the painted pixels. Drawing the SVG directly onto a canvas can use
// the OS scheme instead of the one chosen for the embedding page.
async function checkArt(page, selector, colors) {
  const image = page.locator(selector).first()
  const png = await image.screenshot()
  const missing = await page.evaluate(async ({ bytes, colors }) => {
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')
    ctx.drawImage(bitmap, 0, 0)
    const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height)
    const expected = new Set(colors)
    for (let i = 0; i < data.length; i += 4) {
      expected.delete((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
    }
    return [...expected].map(color => color.toString(16))
  }, { bytes: new Uint8Array(png), colors })
  assert.deepEqual(missing, [], selector + ' missing ' + missing.join(', '))
}

async function checkLayout(page) {
  const clipped = await page.evaluate(() => {
    const controls = document.querySelectorAll('.masthead a, appearance-picker button, summary, #query, #matches a')
    return [...controls, document.documentElement].filter(node => {
      const rect = node.getBoundingClientRect()
      return rect.left < -1 || rect.right > innerWidth + 1 || node.scrollWidth > node.clientWidth + 1
    }).map(node => node.className || node.tagName)
  })
  assert.deepEqual(clipped, [], 'Overflow on ' + page.url() + ': ' + clipped.join(', '))
}

async function check(browser, viewport) {
  const context = await browser.newContext({ viewport })
  const errors = []
  context.on('weberror', event => errors.push(event.error().message))
  context.on('response', res => { if (res.status() >= 400) errors.push(res.url()) })
  await context.route('**/api/**', route => {
    errors.push(route.request().url())
    return route.abort()
  })
  const sheet = await context.newPage()
  const requests = []
  sheet.on('request', req => requests.push(req.url()))
  await sheet.goto(root)
  await sheet.locator('#preview-query').waitFor()
  const link = sheet.locator('.manual-link')
  assert.equal(await link.getAttribute('href'), '/compendium/')
  assert.deepEqual(requests.filter(url => url.startsWith(manual)), [])

  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const appearance = page.getByRole('button', { name: /^Appearance:/ })
  const option = name => page.getByRole('menuitemradio', { name })
  const ink = () => page.locator('main').evaluate(node => getComputedStyle(node).color)
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto(manual + 'approved-skills.html')
  assert.equal(await appearance.getAttribute('aria-label'), 'Appearance: System')
  assert.equal(await ink(), 'rgb(244, 232, 210)')
  await checkArt(page, '.illustration img', [0xf4e8d2, 0xf18c76, 0x211f19])
  await appearance.press('Enter')
  assert.equal(await option('System').getAttribute('aria-checked'), 'true')
  for (const item of await page.getByRole('menuitemradio').all()) {
    const box = await item.boundingBox()
    assert(box.width >= 44 && box.height >= 44)
    assert(await item.evaluate(button => {
      const range = document.createRange()
      range.selectNodeContents(button.lastChild)
      return range.getClientRects().length === 1
    }), 'Appearance labels should fit on one line')
  }
  await checkLayout(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  assert(await appearance.evaluate(node => node === document.activeElement))
  assert.equal(await ink(), 'rgb(33, 31, 25)')
  await checkArt(page, '.brand img', [0x4b5928])
  await checkArt(page, '.illustration img', [0x211f19, 0xa23927, 0xfff6e6])
  await page.emulateMedia({ colorScheme: 'light' })
  await appearance.press('ArrowUp')
  assert(await option('Dark').evaluate(node => node === document.activeElement))
  await page.keyboard.press('Escape')
  assert.equal(await appearance.getAttribute('aria-expanded'), 'false')
  await appearance.click()
  await option('Dark').click()
  assert.equal(await appearance.getAttribute('aria-label'), 'Appearance: Dark')
  await checkArt(page, '.brand img', [0xbbc98b])
  await checkArt(page, '.illustration img', [0xf4e8d2, 0xf18c76])
  await page.reload()
  assert.equal(await ink(), 'rgb(244, 232, 210)')
  await page.emulateMedia({ media: 'print' })
  assert.equal(await appearance.isVisible(), false)
  assert.equal(await ink(), 'rgb(0, 0, 0)')
  await checkArt(page, '.illustration img', [0x211f19, 0xa23927])
  await page.emulateMedia({ media: 'screen' })
  await page.goto(manual + 'approved-campaign.html')
  await checkArt(page, '.cell-art img', [0xf4e8d2])
  const cdp = await context.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.addInitScript(observeSearch)
  const query = page.locator('#query')
  const scope = page.getByRole('switch')
  const target = page.locator('main :target')
  for (const edition of ['', 'approved.html']) {
    await page.goto(manual + edition)
    assert.equal(await appearance.getAttribute('aria-label'), 'Appearance: Dark')
    assert.equal(page.url(), manual + edition)
    await query.pressSequentially('knight')
    const stats = await page.evaluate(() => window.searchStats)
    assert(stats.headings > 0 && stats.inputMs.length === 6)
    console.log(JSON.stringify({ width: viewport.width, edition: edition || 'full', ...stats }))
    await checkLayout(page)
    const id = edition ? 'fallout.class.knight' : 'knight'
    const result = page.locator('#matches a').first()
    assert((await result.getAttribute('href')).endsWith('#' + id))
    await result.click()
    await page.waitForURL('**#' + id)
    assert.equal(await target.getAttribute('id'), id)
    await page.goBack()
    await query.fill('unmatchedxyz')
    assert.equal(await page.locator('.lookup [role=status]').textContent(), '0 matches')
    await query.fill('knight')
    await scope.press('Space')
    await page.waitForURL(manual + (edition ? 'index.html' : 'approved.html') + '?q=knight')
    assert.equal(await query.inputValue(), 'knight')
  }

  await page.goto(manual + 'approved-prestige.html')
  await checkLayout(page)
  const art = page.locator('main img')
  assert(await art.count() > 0)
  await art.evaluateAll(images => Promise.all(images.map(image => {
    image.loading = 'eager'
    return image.decode()
  })))
  const outline = page.locator('.outline')
  if (!await outline.evaluate(node => node.open)) await outline.locator(':scope > summary').click()
  await checkLayout(page)
  await outline.locator('a[href="#fallout.class.knight"]').click()
  await page.waitForURL('**/approved-prestige.html#fallout.class.knight')
  await page.locator('.campaign-switch[href$="#knight"]').waitFor()
  await scope.click()
  await page.waitForURL('**/guide-classes.html#knight')
  await page.goBack()
  assert.equal(await target.getAttribute('id'), 'fallout.class.knight')
  await page.goto(manual + 'fallout-player-combat.html#radiation')
  await page.waitForURL('**/guide-health.html#radiation-exposure')
  await query.fill('radiation sickness')
  await page.locator('#matches a').first().click()
  await page.waitForURL('**/guide-health.html#radiation-sickness')
  await page.goto(manual + 'guide-combat.html#suppressing-or-covering-fire')
  await page.waitForURL('**/guide-combat.html#burst-fire-autofire-and-suppression')
  await page.goto(manual + 'guide-characters.html#the-first-game-session')
  await page.waitForURL('**/guide-campaign.html#the-first-game-session')
  assert.deepEqual(errors, [])
  await context.close()
}

try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await check(browser, { width: 1366, height: 768 })
    await check(browser, { width: 320, height: 640 })
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
