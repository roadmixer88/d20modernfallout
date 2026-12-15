import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { parseArgs } from 'node:util'
import { preview } from 'vite'
import { sampleCharacter } from '../apps/web/src/sample.js'
import { listCampaignEquipment } from '../packages/compendium/campaign-equipment.js'

const { values } = parseArgs({ options: { runs: { type: 'string', default: '1' } } })
const runs = Number(values.runs)
assert(Number.isSafeInteger(runs) && runs > 0, 'Use --runs with a positive integer')
const { chromium } = createRequire(import.meta.url)('playwright')
const rosterKey = 'd20-modern-fallout-created-v1'
const sampleKey = 'd20-modern-fallout-rowan-v1'
const equipmentPath = '/api/compendium/equipment'
const linked = { id: 'homebrew.benchmark', name: 'Benchmark item', kind: 'melee', stockUnit: 'weapon', attackType: 'Melee' }
const catalogBody = JSON.stringify({ items: [...listCampaignEquipment(), linked] })
const profiles = [{ mbps: 10, latency: 80 }, { mbps: 3, latency: 150 }]
const cases = [
  { size: 0 }, { size: 1 }, { size: 25 },
  ...['success', 'slow', 'failure'].map(catalog => ({ size: 25, catalog })),
]

function fixture({ size, catalog }) {
  if (!size) return []
  const characters = Array.from({ length: size }, (_, index) => ({
    ...sampleCharacter, created: true, name: 'Test ' + index, id: 'test-' + index,
    notebook: [{ id: 'log', title: 'Session log', body: 'Example note. '.repeat(40) }],
    conditions: [{ id: 'fog', kind: 'custom', name: 'Fog', active: true, effects: [] }],
  }))
  if (catalog) {
    characters[0].inventory = [...sampleCharacter.inventory,
      { id: 'item', name: linked.name, catalogId: linked.id, stockUnit: linked.stockUnit, quantity: 1 }]
    characters[0].equipped = { weaponIds: ['item'], armorId: null }
  }
  return [{ name: rosterKey, value: JSON.stringify({ activeId: characters[0].id, characters }) }]
}

// Respond inside preview so Playwright routing does not disable the browser cache.
let current
function configurePreviewServer(server) {
  server.middlewares.use('/api', (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'GET' || req.originalUrl !== equipmentPath) return res.writeHead(404).end()
    const failed = current.catalog === 'failure'
    const respond = () => res.writeHead(failed ? 503 : 200, { 'Content-Type': 'application/json' })
      .end(failed ? '' : catalogBody)
    if (current.catalog === 'slow') setTimeout(respond, 1000)
    else respond()
  })
}

function observe({ catalog, itemName }) {
  const stats = window.benchmark = { longTasks: 0, longTaskMs: 0 }
  new PerformanceObserver(list => {
    stats.lcpMs = list.getEntries().at(-1).startTime
  }).observe({ type: 'largest-contentful-paint', buffered: true })
  new PerformanceObserver(list => {
    for (const task of list.getEntries()) {
      stats.longTasks++
      stats.longTaskMs += task.duration
    }
  }).observe({ type: 'longtask', buffered: true })
  new MutationObserver((_, observer) => {
    if (document.querySelector('#preview-query')) stats.mountMs ??= performance.now()
    if (document.querySelector('.quick-skills .status')?.textContent === '1 check found.') {
      stats.searchMs ??= performance.now()
    }
    if (catalog && (catalog === 'failure'
      ? document.querySelector('.quick-attacks')?.textContent.includes('Retry catalog')
      : document.querySelector('.quick-attack strong')?.textContent === itemName)) {
      stats.catalogOutcomeMs ??= performance.now()
    }
    if (stats.searchMs && (!catalog || stats.catalogOutcomeMs)) observer.disconnect()
  }).observe(document, { subtree: true, childList: true, characterData: true })
}

async function measure(page, scenario, url, cache) {
  // A failed fetch with an unread body can be absent from Resource Timing.
  const paths = []
  const record = request => paths.push(new URL(request.url()).pathname)
  page.on('request', record)
  if (cache === 'cold') await page.goto(url)
  else await page.reload()
  const expected = scenario.size ? 'Test 0' : sampleCharacter.name
  assert.equal(await page.locator('h1').innerText(), expected)
  await page.waitForFunction(() => window.benchmark.lcpMs)
  await page.locator('#preview-query').fill('survival')
  await page.waitForFunction(linked => window.benchmark.searchMs && (!linked || window.benchmark.catalogOutcomeMs),
    Boolean(scenario.catalog))
  page.off('request', record)
  const stats = await page.evaluate(() => {
    const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
    return {
      ...window.benchmark, fcpMs: performance.getEntriesByName('first-contentful-paint')[0].startTime,
      encodedBytes: entries.reduce((total, entry) => total + entry.encodedBodySize, 0),
      transferBytes: entries.reduce((total, entry) => total + entry.transferSize, 0),
    }
  })
  stats.requests = paths.length
  stats.catalogRequests = paths.filter(path => path.startsWith('/api/')).length
  assert.equal(stats.catalogRequests, Number(Boolean(scenario.catalog)))
  await page.locator('.character-header summary').click()
  await page.locator('#edit-name').fill('Edited')
  await page.evaluate(() => {
    window.savedBytes = 0
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      write.call(this, key, value)
      if (this === localStorage) window.savedBytes += new TextEncoder().encode(value).length
    }
  })
  await page.locator('form:has(#edit-name) button[type=submit]').click()
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), scenario.size ? rosterKey : sampleKey)
  assert.equal(scenario.size ? saved.characters[0].name : saved.name, 'Edited')
  stats.savedBytes = await page.evaluate(() => window.savedBytes)
  assert(stats.savedBytes > 0)
  return stats
}

async function runPair(browser, origin, profile, scenario, run) {
  const localStorage = fixture(scenario)
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 }, storageState: { cookies: [], origins: [{ origin, localStorage }] },
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    await page.addInitScript(observe, { catalog: scenario.catalog, itemName: linked.name })
    const session = await context.newCDPSession(page)
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await session.send('Network.enable')
    await session.send('Network.emulateNetworkConditions', {
      offline: false, latency: profile.latency, downloadThroughput: profile.mbps * 125000, uploadThroughput: 250000,
    })
    for (const cache of ['cold', 'warm']) {
      if (cache === 'warm') await page.evaluate(entries => {
        localStorage.clear()
        for (const { name, value } of entries) localStorage.setItem(name, value)
      }, localStorage)
      const metrics = await measure(page, scenario, origin, cache)
      console.log(JSON.stringify({ chrome: browser.version(), run, ...profile, ...scenario, cache, ...metrics }))
    }
  } finally {
    await context.close()
  }
}

const server = await preview({
  logLevel: 'error', plugins: [{ name: 'benchmark-catalog', configurePreviewServer }],
  preview: { host: '127.0.0.1', port: 4196 },
})
try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const origin = new URL(server.resolvedUrls.local[0]).origin
    for (let run = 1; run <= runs; run++) {
      for (const profile of profiles) {
        for (current of cases) await runPair(browser, origin, profile, current, run)
      }
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
