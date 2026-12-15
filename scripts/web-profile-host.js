import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { parseArgs } from 'node:util'

const { values } = parseArgs({ options: {
  runs: { type: 'string', default: '1' },
  node: { type: 'boolean', default: false },
} })
const runs = Number(values.runs)
assert(Number.isSafeInteger(runs) && runs > 0, 'Use --runs with a positive integer')
export const nodeHost = values.node

async function startHost(port, configurePreviewServer) {
  const host = '127.0.0.1'
  if (nodeHost) {
    const { createAppServer } = await import('../apps/api/server.js')
    const server = createAppServer()
    server.listen(0, host)
    await once(server, 'listening')
    return {
      origin: 'http://' + host + ':' + server.address().port,
      close: () => new Promise(resolve => server.close(resolve)),
    }
  }
  const { preview } = await import('vite')
  const server = await preview({
    logLevel: 'error', plugins: [{ name: 'benchmark-catalog', configurePreviewServer }],
    preview: { host, port },
  })
  return { origin: new URL(server.resolvedUrls.local[0]).origin, close: () => server.close() }
}

export async function profileWeb(port, configurePreviewServer, measure) {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const server = await startHost(port, configurePreviewServer)
  try {
    const browser = await chromium.launch({ channel: 'chrome', headless: true })
    try {
      for (let run = 1; run <= runs; run++) {
        for (const profile of [{ mbps: 10, latency: 80 }, { mbps: 3, latency: 150 }]) {
          const report = stats => console.log(JSON.stringify({
            chrome: browser.version(), host: nodeHost ? 'node' : 'preview', run, ...profile, ...stats,
          }))
          await measure(browser, server.origin, profile, report)
        }
      }
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}
