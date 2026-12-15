import assert from 'node:assert/strict'
import { profileWeb } from './web-profile-host.js'
import { sections } from '../apps/web/src/sample.js'
import { listCampaignEquipment } from '../packages/compendium/campaign-equipment.js'
import { listCampaignRules } from '../packages/compendium/campaign-rules.js'

const screens = {
  creation: '.creation form input',
  skills: '#skill-search',
  combat: '#attacks',
  gear: '.gear-toolbar button',
  progression: '.progression button',
  campaign: 'input[aria-label="Search notes"]',
  catalog: '.catalog-controls input',
  rules: '.catalog-controls input',
}

function configurePreviewServer(server) {
  const catalogs = new Map([
    ['/api/compendium/equipment', JSON.stringify({ items: listCampaignEquipment() })],
    ['/api/compendium/rules', JSON.stringify({ items: listCampaignRules() })],
  ])
  server.middlewares.use('/api', (req, res) => {
    const body = catalogs.get(req.originalUrl)
    if (req.method !== 'GET' || !body) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(body)
  })
}

// Start at the actual click, excluding Playwright's wait for the button.
function observe({ heading, selector }) {
  document.addEventListener('click', () => {
    const start = performance.now()
    const stats = window.screenStats = { start }
    new MutationObserver((_, observer) => {
      const elapsed = performance.now() - start
      if (document.querySelector('.screen-pending [role=status]')) stats.loadingMs ??= elapsed
      if (document.querySelector('.screen-pending [role=alert]')) stats.failed = true
      const title = document.querySelector(heading ? '#section-heading' : '.creation h1')
      if (title?.textContent !== (heading ?? 'Create a character')) return
      stats.mountedMs ??= elapsed
      if (document.querySelector(selector)) {
        stats.readyMs = elapsed
        observer.disconnect()
      }
    }).observe(document, { subtree: true, childList: true, characterData: true })
  }, { once: true, capture: true })
}

async function measure(browser, url, profile, screen) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    const cdp = await context.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: profile.latency, downloadThroughput: profile.mbps * 125000, uploadThroughput: 250000,
    })
    const manualRequests = []
    page.on('request', request => {
      if (new URL(request.url()).pathname.startsWith('/compendium')) manualRequests.push(request.url())
    })
    await page.goto(url)
    await page.locator('#preview-query').waitFor()
    const heading = sections[screen]
    const selector = screens[screen]
    await page.evaluate(observe, { heading, selector })
    const button = heading ? page.locator('.tabs').getByRole('button', { name: heading, exact: true })
      : page.locator('#create-character')
    const expectsCatalog = ['rules', 'gear', 'catalog'].includes(screen)
    await button.click()
    await page.waitForFunction(() => window.screenStats?.failed || window.screenStats?.readyMs != null)
    assert(!await page.evaluate(() => window.screenStats.failed), 'Failed to open ' + screen)
    await page.locator(selector).first().waitFor()
    // Gear's toolbar can be ready while its background request is still running.
    if (expectsCatalog) await page.waitForFunction(() => performance.getEntriesByType('resource')
      .some(entry => new URL(entry.name).pathname.startsWith('/api/')))
    const stats = await page.evaluate(() => {
      const { start, ...times } = window.screenStats
      const entries = performance.getEntriesByType('resource').filter(entry => entry.startTime >= start)
      const assets = entries.filter(entry => new URL(entry.name).pathname.startsWith('/assets/'))
      const api = entries.filter(entry => new URL(entry.name).pathname.startsWith('/api/'))
      return {
        ...times, assetRequests: assets.length, assetBytes: assets.reduce((n, item) => n + item.encodedBodySize, 0),
        catalogRequests: api.length, catalogStartMs: api[0] && api[0].startTime - start, catalogWaitMs: api[0]?.duration,
      }
    })
    assert.deepEqual(manualRequests, [])
    assert.equal(stats.catalogRequests, Number(expectsCatalog), 'Unexpected catalog request count for ' + screen)
    return stats
  } finally {
    await context.close()
  }
}

await profileWeb(4197, configurePreviewServer, async (browser, origin, profile, report) => {
  for (const screen of Object.keys(screens)) {
    const stats = await measure(browser, origin, profile, screen)
    report({ screen, ...stats })
  }
})
