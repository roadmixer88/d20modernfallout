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

async function checkLayout(page) {
  const clipped = await page.evaluate(() => {
    const controls = document.querySelectorAll('.masthead a, summary, #query, #matches a')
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
  const cdp = await context.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.addInitScript(observeSearch)
  const query = page.locator('#query')
  const scope = page.getByRole('switch')
  const target = page.locator('main :target')
  for (const edition of ['', 'approved.html']) {
    await page.goto(manual + edition)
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
  await page.waitForURL('**/fallout-player-perks-classes.html#knight')
  await page.goBack()
  assert.equal(await target.getAttribute('id'), 'fallout.class.knight')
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
