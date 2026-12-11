import { createServer } from 'node:http'
import { findCampaignEquipment, listCampaignEquipment } from '../../packages/compendium/campaign-equipment.js'
import { findCampaignRule, listCampaignRules } from '../../packages/compendium/campaign-rules.js'

const host = '127.0.0.1'
const port = 3001
const catalogs = {
  equipment: { list: listCampaignEquipment, find: findCampaignEquipment },
  rules: { list: listCampaignRules, find: findCampaignRule },
}

const server = createServer((request, response) => {
  const pathname = request.url?.split('?')[0]

  response.setHeader('Content-Type', 'application/json; charset=utf-8')

  if (request.method === 'GET' && pathname === '/api/health') {
    response.end(JSON.stringify({ status: 'ok' }))
    return
  }

  const catalogMatch = /^\/api\/compendium\/(equipment|rules)(?:\/([^/]+))?$/.exec(pathname ?? '')
  if (request.method === 'GET' && catalogMatch) {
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
  response.end(JSON.stringify({ error: 'Not found' }))
})

server.listen(port, host, () => {
  console.log(`API listening on http://${host}:${port}`)
})
