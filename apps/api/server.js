import { createServer } from 'node:http'
import { findCampaignEquipment, listCampaignEquipment } from '../../packages/compendium/campaign-equipment.js'

const host = '127.0.0.1'
const port = 3001
const equipmentPath = '/api/compendium/equipment'

const server = createServer((request, response) => {
  const pathname = request.url?.split('?')[0]

  response.setHeader('Content-Type', 'application/json; charset=utf-8')

  if (request.method === 'GET' && pathname === '/api/health') {
    response.end(JSON.stringify({ status: 'ok' }))
    return
  }

  if (request.method === 'GET' && pathname === equipmentPath) {
    response.end(JSON.stringify({ items: listCampaignEquipment() }))
    return
  }

  const itemMatch = /^\/api\/compendium\/equipment\/([^/]+)$/.exec(pathname ?? '')
  if (request.method === 'GET' && itemMatch) {
    let id
    try {
      id = decodeURIComponent(itemMatch[1])
    } catch {
      // A malformed URL segment cannot match a catalog ID.
    }
    const item = id && findCampaignEquipment(id)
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
