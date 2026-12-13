import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { server } from '../../api/server.js'
import { customFile } from '../../../packages/compendium/equipment-catalog.js'

let base

beforeAll(async () => {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = `http://127.0.0.1:${server.address().port}/api`
})

afterAll(() => new Promise(resolve => server.close(resolve)))

test('health and catalog reads work and every route rejects writes before dispatch', async () => {
  const original = readFileSync(customFile)
  const health = base + '/health'
  expect(await (await fetch(health)).json()).toEqual({ status: 'ok' })
  const routes = [health, base + '/unknown']
  const snapshots = new Map()
  for (const name of ['equipment', 'rules']) {
    const collection = base + '/compendium/' + name
    const response = await fetch(collection)
    expect(response.status).toBe(200)
    const body = await response.text()
    snapshots.set(collection, body)
    const [first] = JSON.parse(body).items
    const detail = collection + '/' + encodeURIComponent(first.id)
    expect(await (await fetch(detail)).json()).toEqual({ item: first })
    routes.push(collection, detail)
  }
  for (const url of routes) {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const response = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Test' }),
      })
      expect(response.status, method + ' ' + url).toBe(405)
      expect(response.headers.get('allow')).toBe('GET')
      expect(await response.json()).toEqual({ error: 'Method not allowed' })
    }
  }
  for (const [url, snapshot] of snapshots) expect(await (await fetch(url)).text()).toBe(snapshot)
  expect(readFileSync(customFile).equals(original)).toBe(true)
  expect((await fetch(base + '/unknown')).status).toBe(404)
})
