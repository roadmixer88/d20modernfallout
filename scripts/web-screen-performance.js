import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { parseArgs } from 'node:util'
import { preview } from 'vite'
import { sections } from '../apps/web/src/sample.js'
import { listCampaignEquipment } from '../packages/compendium/campaign-equipment.js'
import { listCampaignRules } from '../packages/compendium/campaign-rules.js'

const { values } = parseArgs({ options: { runs: { type: 'string', default: '1' } } })
const runs = Number(values.runs)
assert(Number.isSafeInteger(runs) && runs > 0, 'Use --runs with a positive integer')
const { chromium } = createRequire(import.meta.url)('playwright')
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
const catalogs = new Map([
  ['/api/compendium/equipment', JSON.stringify({ items: listCampaignEquipment() })],
  ['/api/compendium/rules', JSON.stringify({ items: listCampaignRules() })],
])

function configurePreviewServer(server) {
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
    assert.equal(stats.catalogRequests, Number(expectsCatalog), 'Unexpected catalog request count for ' + screen)
    return stats
  } finally {
    await context.close()
  }
}

const server = await preview({
  logLevel: 'error', plugins: [{ name: 'screen-catalogs', configurePreviewServer }],
  preview: { host: '127.0.0.1', port: 4197 },
})
try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (let run = 1; run <= runs; run++) {
      for (const profile of [{ mbps: 10, latency: 80 }, { mbps: 3, latency: 150 }]) {
        for (const screen of Object.keys(screens)) {
          const stats = await measure(browser, server.resolvedUrls.local[0], profile, screen)
          console.log(JSON.stringify({ chrome: browser.version(), run, ...profile, screen, ...stats }))
        }
      }
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
