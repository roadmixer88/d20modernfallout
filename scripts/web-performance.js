import assert from 'node:assert/strict'
import { nodeHost, profileWeb } from './web-profile-host.js'
import { sampleCharacter } from '../apps/web/src/sample.js'
import { listCampaignEquipment } from '../packages/compendium/campaign-equipment.js'

const rosterKey = 'd20-modern-fallout-created-v1'
const sampleKey = 'd20-modern-fallout-rowan-v1'
const equipmentPath = '/api/compendium/equipment'
const equipment = listCampaignEquipment()
const linked = nodeHost ? equipment.find(item => item.kind === 'melee' && item.stockUnit === 'weapon')
  : { id: 'homebrew.benchmark', name: 'Benchmark item', kind: 'melee', stockUnit: 'weapon', attackType: 'Melee' }
const catalogBody = nodeHost ? null : JSON.stringify({ items: [...equipment, linked] })
const cases = [
  { size: 0 }, { size: 1 }, { size: 25 },
  ...(nodeHost ? ['success'] : ['success', 'slow', 'failure']).map(catalog => ({ size: 25, catalog })),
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
    // A built-in item may already be visible while its catalog is still loading.
    if (catalog && !stats.catalogOutcomeMs) {
      const panel = document.querySelector('.quick-attacks')?.textContent
      const retry = panel?.includes('Retry catalog')
      const ready = !retry && !panel?.includes('Loading equipped items')
        && document.querySelector('.quick-attack strong')?.textContent === itemName
      if (catalog === 'failure' ? retry : ready) stats.catalogOutcomeMs = performance.now()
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
      assetTransferBytes: entries.filter(entry => new URL(entry.name).pathname.startsWith('/assets/'))
        .reduce((total, entry) => total + entry.transferSize, 0),
      encodedBytes: entries.reduce((total, entry) => total + entry.encodedBodySize, 0),
      transferBytes: entries.reduce((total, entry) => total + entry.transferSize, 0),
    }
  })
  assert(!paths.some(path => path.startsWith('/compendium')), 'Unexpected manual request')
  stats.requests = paths.length
  stats.catalogRequests = paths.filter(path => path.startsWith('/api/')).length
  assert.equal(stats.catalogRequests, Number(Boolean(scenario.catalog)))
  if (scenario.catalog === 'success') {
    const responseEnd = await page.evaluate(path =>
      performance.getEntriesByName(location.origin + path)[0]?.responseEnd, equipmentPath)
    assert(responseEnd > 0 && stats.catalogOutcomeMs >= responseEnd, 'Catalog readiness preceded response')
  }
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

async function runPair(browser, origin, profile, scenario, report) {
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
      report({ ...scenario, cache, ...metrics })
    }
  } finally {
    await context.close()
  }
}

await profileWeb(4196, configurePreviewServer, async (browser, origin, profile, report) => {
  for (current of cases) await runPair(browser, origin, profile, current, report)
})
