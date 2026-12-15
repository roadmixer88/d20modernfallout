import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createServer as createSecureServer } from 'node:https'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadSite, representation, serve } from './site.js'
import { findCampaignEquipment, listCampaignEquipment } from '../../packages/compendium/campaign-equipment.js'
import { findCampaignRule, listCampaignRules } from '../../packages/compendium/campaign-rules.js'

const catalogs = {
  equipment: { list: listCampaignEquipment, find: findCampaignEquipment },
  rules: { list: listCampaignRules, find: findCampaignRule },
}

function handleRequest(request, response, site) {
  response.setHeader('Content-Type', 'application/json; charset=utf-8')

  // Catalog changes ship with deployments. Keep all HTTP routes read-only.
  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' })
    response.end(JSON.stringify({ error: 'Method not allowed' }))
    return
  }

  const pathname = request.url.split('?')[0]
  if (site) {
    if (pathname === '/compendium') {
      response.writeHead(302, { Location: '/compendium/' + request.url.slice(pathname.length) })
      response.end()
      return
    }
    const file = site.get(pathname)
    if (file) return serve(request, response, file)
  }
  if (pathname === '/api/health') {
    response.end(JSON.stringify({ status: 'ok' }))
    return
  }

  const catalogMatch = /^\/api\/compendium\/(equipment|rules)(?:\/([^/]+))?$/.exec(pathname)
  if (catalogMatch) {
    const [, category, segment] = catalogMatch
    const catalog = catalogs[category]
    if (segment === undefined) {
      response.end(JSON.stringify({ items: catalog.list() }))
      return
    }
    let id
    try {
      id = decodeURIComponent(segment)
    } catch {
      // A malformed URL segment cannot match a catalog ID.
    }
    const item = id && catalog.find(id)
    if (item) {
      response.end(JSON.stringify({ item }))
      return
    }
  }

  response.statusCode = 404
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify({ error: 'Not found' }))
}

function createReadOnlyServer(site, tls) {
  const handle = (request, response) => handleRequest(request, response, site)
  const http = tls ? createSecureServer(tls, handle) : createServer(handle)
  // Node dispatches CONNECT separately from normal HTTP requests.
  http.on('connect', (_, socket) => {
    socket.end('HTTP/1.1 405 Method Not Allowed\r\nAllow: GET\r\nConnection: close\r\n\r\n')
  })
  return http
}

export const server = createReadOnlyServer()

export function createAppServer({ dist = fileURLToPath(new URL('../../dist/', import.meta.url)), previousDist, tls } = {}) {
  const site = loadSite(dist, previousDist)
  // Catalog contents change only on deployment. Prepare the large lists once.
  for (const [name, catalog] of Object.entries(catalogs)) {
    const body = Buffer.from(JSON.stringify({ items: catalog.list() }))
    site.set('/api/compendium/' + name, representation(body, 'application/json; charset=utf-8', 'no-store'))
  }
  return createReadOnlyServer(site, tls)
}

export function localHttpsOptions(env) {
  const { TLS_CERT_FILE, TLS_KEY_FILE, LOCALAPPDATA } = env
  if (TLS_CERT_FILE && TLS_KEY_FILE) {
    return { cert: readFileSync(TLS_CERT_FILE), key: readFileSync(TLS_KEY_FILE) }
  }
  if (TLS_CERT_FILE || TLS_KEY_FILE || !LOCALAPPDATA) {
    throw new Error('Set both TLS_CERT_FILE and TLS_KEY_FILE to local PEM files.')
  }
  const dir = join(LOCALAPPDATA, 'D20ModernFallout', 'tls')
  return { cert: readFileSync(join(dir, 'localhost.crt')), key: readFileSync(join(dir, 'localhost.key')) }
}

if (import.meta.main ?? process.argv[1] === fileURLToPath(import.meta.url)) {
  const tls = process.argv.includes('--local-https') ? localHttpsOptions(process.env) : undefined
  const web = Boolean(tls) || process.argv.includes('--web')
  const app = web ? createAppServer({ previousDist: process.env.PREVIOUS_DIST, tls }) : server
  // Only the combined HTTP host is configurable. Local HTTPS stays on loopback.
  const configurable = web && !tls
  const host = configurable && process.env.HOST ? process.env.HOST : '127.0.0.1'
  const port = tls ? 8443 : Number(configurable && process.env.PORT || 3001)
  app.listen(port, host, () => {
    const address = host.includes(':') ? '[' + host + ']' : host
    console.log(`${web ? 'Sheet and API' : 'API'} listening on ${tls ? 'https' : 'http'}://${address}:${app.address().port}`)
  })
}
