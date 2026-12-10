import { createServer } from 'node:http'

const host = '127.0.0.1'
const port = 3001

const server = createServer((request, response) => {
  const pathname = request.url?.split('?')[0]

  response.setHeader('Content-Type', 'application/json; charset=utf-8')

  if (request.method === 'GET' && pathname === '/api/health') {
    response.end(JSON.stringify({ status: 'ok' }))
    return
  }

  response.statusCode = 404
  response.end(JSON.stringify({ error: 'Not found' }))
})

server.listen(port, host, () => {
  console.log(`API listening on http://${host}:${port}`)
})
