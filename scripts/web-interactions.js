import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { preview } from 'vite'
import { sections } from '../apps/web/src/sample.js'
import { listCampaignEquipment } from '../packages/compendium/campaign-equipment.js'
import { listCampaignRules } from '../packages/compendium/campaign-rules.js'

const { values } = parseArgs({ options: {
  dist: { type: 'string', default: 'dist' },
  trace: { type: 'string' },
} })
const { chromium } = createRequire(import.meta.url)('playwright')
const catalogs = new Map([
  ['/api/compendium/equipment', JSON.stringify({ items: listCampaignEquipment() })],
  ['/api/compendium/rules', JSON.stringify({ items: listCampaignRules() })],
])

function configurePreviewServer(server) {
  let failOnce = true
  server.middlewares.use('/api', (req, res) => {
    const body = catalogs.get(req.originalUrl)
    if (req.method !== 'GET' || !body) return res.writeHead(404).end()
    res.setHeader('Cache-Control', 'no-store')
    if (failOnce && req.originalUrl.endsWith('/rules')) {
      failOnce = false
      return res.writeHead(503).end()
    }
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(body)
  })
}

async function profile(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.setDefaultTimeout(12000)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 80, downloadThroughput: 1250000, uploadThroughput: 250000,
  })
  // Count commits without retaining React roots or adding a dependency to the app.
  await page.addInitScript(() => {
    window.commits = 0
    const captureStart = () => { window.inputStart ??= performance.now() }
    document.addEventListener('click', captureStart, true)
    document.addEventListener('input', captureStart, true)
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true,
      inject: () => 1,
      onCommitFiberRoot: () => {
        window.commits++
        window.lastCommit = performance.now()
      },
    }
  })
  const requests = []
  page.on('request', req => {
    const path = new URL(req.url()).pathname
    if (path.startsWith('/api/')) requests.push(path.split('/').at(-1))
  })
  const report = data => console.log(JSON.stringify(data))
  const button = name => page.getByRole('button', { name, exact: true })
  const wait = selector => page.locator(selector).first().waitFor()
  const go = async (section, selector) => {
    await button(sections[section]).click()
    await wait(selector)
  }
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics'))
    .metrics.map(({ name, value }) => [name, value]))
  async function snapshot(name) {
    await cdp.send('HeapProfiler.collectGarbage')
    const { JSHeapUsedSize, Nodes } = await metrics()
    report({ name, heapBytes: JSHeapUsedSize, retainedNodes: Nodes,
      ...await page.evaluate(() => ({ elements: document.querySelectorAll('*').length,
        mountedRolls: document.querySelectorAll('.roll-entry').length })) })
  }
  async function measure(name, action) {
    const offset = requests.length
    const before = await metrics()
    await page.evaluate(name => {
      performance.mark(name)
      window.startCommits = window.commits
      window.inputStart = null
    }, name)
    await action()
    const stats = await page.evaluate(async name => {
      // Two frames provide a paint opportunity after the expected DOM change.
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      const duration = performance.measure(name + ' complete', name).duration
      return {
        commits: window.commits - window.startCommits,
        inputToCommitMs: Math.round(window.lastCommit - window.inputStart),
        elapsedMs: Math.round(duration),
      }
    }, name)
    assert(stats.commits > 0 && stats.inputToCommitMs >= 0, 'No measured update for ' + name)
    const after = await metrics()
    report({ name, ...stats, scriptMs: Math.round((after.ScriptDuration - before.ScriptDuration) * 1000),
      layoutMs: Math.round((after.LayoutDuration - before.LayoutDuration) * 1000),
      requests: requests.slice(offset) })
  }

  await page.goto(url)
  await wait('#preview-query')
  assert(await page.evaluate(() => window.commits > 0), 'React commit counter unavailable')
  report({ chrome: browser.version(), dist: values.dist, cpuSlowdown: 4, mbps: 10, latencyMs: 80 })
  if (values.trace) await browser.startTracing(page, { path: values.trace,
    categories: ['devtools.timeline', 'blink.user_timing', 'v8.execute'] })
  try {
    await measure('type-skill', async () => {
      await page.locator('#preview-query').pressSequentially('survival')
      assert.equal(await page.locator('.quick-skills .status').textContent(), '1 check found.')
    })
    await page.locator('#create-character').click()
    await page.locator('.species-summary button').click()
    await page.locator('dialog input[type=radio]:enabled:not(:checked)').first().click()
    await measure('apply-species', async () => {
      await button('Apply species').click()
      await page.locator('dialog').waitFor({ state: 'detached' })
    })
    await button('Cancel creation').click()
    await go('progression', '.level-class-open')
    await page.locator('.level-class-open').click()
    await page.getByRole('radio', { name: 'Strong', exact: true }).click()
    await measure('preview-level', async () => {
      await button('Preview class').click()
      await wait('.level-gains')
    })
    await go('gear', '.gear-toolbar')
    await page.waitForFunction(() => performance.getEntriesByType('resource')
      .some(entry => entry.name.endsWith('/api/compendium/equipment')))
    await measure('gear-dialog', async () => {
      await button('Add custom armor').click()
      await wait('dialog')
    })
    await page.keyboard.press('Escape')
    const search = page.locator('.catalog-controls input')
    await measure('rules-failed', () => go('rules', 'main [role=alert]'))
    await measure('rules-retry', async () => {
      await button('Retry').click()
      await search.waitFor()
    })
    await measure('rules-search', async () => {
      await search.pressSequentially('strong')
      await wait('.catalog-results li')
    })
    await measure('rules-empty', async () => {
      await search.fill('zzzz-unmatched-zzzz')
      await wait('.catalog-pages [role=status]')
      assert.equal(await page.locator('.catalog-results li').count(), 0)
    })
    const overview = () => go('overview', '#preview-query')
    await overview()
    await snapshot('before-switches')
    for (let i = 1; i <= 5; i++) {
      await measure('rules-return-' + i, () => go('rules', '.catalog-controls input'))
      await overview()
    }
    await snapshot('after-switches')
    await go('progression', '.level-class-open')
    await measure('include-advanced', async () => {
      await button('Include advanced classes').click()
      await page.getByText('Loading advanced classes…').waitFor({ state: 'hidden' })
      assert.equal(await page.locator('.level-planner [role=alert]').count(), 0)
    })
    await overview()
    const roll = page.locator('[aria-label="Roll Dexterity"]')
    // Build a long session through the real handler, in one React batch.
    await roll.evaluate(node => {
      for (let i = 0; i < 500; i++) node.click()
    })
    const history = page.locator('.roll-history [role=status]')
    await history.filter({ hasText: 'Roll 500,' }).waitFor({ state: 'attached' })
    await snapshot('expanded-500')
    await measure('roll-expanded', () => roll.click())
    await button('Show full-size roll history').click()
    await button('Collapse roll history').click()
    await snapshot('collapsed-501')
    await measure('roll-collapsed', () => roll.click())
    assert.match(await history.textContent(), /Roll 502,/)
    await measure('expand-history', () => button('Expand roll history').click())
    await snapshot('expanded-502')
  } finally {
    if (values.trace) await browser.stopTracing()
  }
}

const server = await preview({
  logLevel: 'error', build: { outDir: resolve(values.dist) },
  plugins: [{ name: 'interaction-catalogs', configurePreviewServer }],
  preview: { host: '127.0.0.1', port: 4198 },
})
try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await profile(browser, server.resolvedUrls.local[0])
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
