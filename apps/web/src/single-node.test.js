import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { createAppServer, localHttpsOptions } from '../../api/server.js'
import { customFile } from '../../../packages/compendium/equipment-catalog.js'

// Simulate Windows cloud placeholders where Dirent misreports file type.
// The existing startup and GET tests must still serve the regular files.
vi.mock('node:fs', async importOriginal => {
  const fs = await importOriginal()
  return { ...fs, readdirSync(directory, options) {
    const entries = fs.readdirSync(directory, options)
    if (!options?.withFileTypes || !String(directory).includes('sheet-host-')) return entries
    return entries.map(entry => ({ name: entry.name, isFile: () => false, isSymbolicLink: () => true }))
  } }
})

const root = mkdtempSync(join(tmpdir(), 'sheet-host-'))
const dist = join(root, 'current')
const previousDist = join(root, 'previous')
const sheet = '<h1>Sheet</h1>' + '<p>Sample character</p>'.repeat(100)
let server, origin

beforeAll(async () => {
  for (const dir of [dist, previousDist]) {
    mkdirSync(join(dir, 'assets'), { recursive: true })
    mkdirSync(join(dir, 'compendium/art'), { recursive: true })
  }
  writeFileSync(join(dist, 'index.html'), sheet)
  writeFileSync(join(dist, 'appearance.js'), 'picker')
  writeFileSync(join(dist, 'appearance.css'), 'picker {}')
  writeFileSync(join(dist, 'assets/skills-BKzBuI-p.js'), 'current')
  writeFileSync(join(dist, 'assets/style-Ccm5RSNm.css'), 'body {}')
  writeFileSync(join(dist, 'compendium/index.html'), 'manual')
  writeFileSync(join(dist, 'compendium/approved-prestige.html'), 'chapter')
  writeFileSync(join(dist, 'compendium/manual.js'), 'search')
  writeFileSync(join(dist, 'compendium/manual.css'), 'main {}')
  writeFileSync(join(dist, 'compendium/art/cover.svg'), '<svg/>')
  writeFileSync(join(previousDist, 'assets/skills-ABcd1234.js'), 'previous')
  writeFileSync(join(previousDist, 'compendium/obsolete.html'), 'removed')
  writeFileSync(join(dist, 'private.json'), '{}')
  mkdirSync(join(dist, 'compendium/not-a-page.html'))
  server = createAppServer({ dist, previousDist })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  origin = 'http://127.0.0.1:' + server.address().port
})

afterAll(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve))
  rmSync(root, { recursive: true, force: true })
})

test('local HTTPS requires both files and never falls back to HTTP for invalid credentials', () => {
  const dir = join(root, 'D20ModernFallout', 'tls')
  mkdirSync(dir, { recursive: true })
  const TLS_CERT_FILE = join(dir, 'localhost.crt')
  const TLS_KEY_FILE = join(dir, 'localhost.key')
  const defaults = { LOCALAPPDATA: root }
  expect(() => localHttpsOptions(defaults)).toThrow(/ENOENT/)
  writeFileSync(TLS_CERT_FILE, 'certificate placeholder')
  writeFileSync(TLS_KEY_FILE, 'key placeholder')
  expect(() => localHttpsOptions({ ...defaults, TLS_CERT_FILE })).toThrow(/both/)
  expect(() => localHttpsOptions({ ...defaults, TLS_KEY_FILE })).toThrow(/both/)
  const tls = localHttpsOptions(defaults)
  expect(tls).toEqual({ cert: Buffer.from('certificate placeholder'), key: Buffer.from('key placeholder') })
  expect(localHttpsOptions({ TLS_CERT_FILE, TLS_KEY_FILE })).toEqual(tls)
  expect(() => createAppServer({ dist, tls })).toThrow()
})

test('sheet and manual revalidate on the same origin and preserve the manual query', async () => {
  const redirect = await fetch(origin + '/compendium?q=strong%20hero&x=1', { redirect: 'manual' })
  expect([301, 302, 307, 308]).toContain(redirect.status)
  expect(redirect.headers.get('location')).toBe('/compendium/?q=strong%20hero&x=1')
  for (const [path, type, content] of [
    ['/', 'text/html', sheet],
    ['/index.html', 'text/html', sheet],
    ['/appearance.js', 'javascript', 'picker'],
    ['/appearance.css', 'text/css', 'picker {}'],
    ['/compendium/?q=strong', 'text/html', 'manual'],
    ['/compendium/approved-prestige.html', 'text/html', 'chapter'],
    ['/compendium/manual.js', 'javascript', 'search'],
    ['/compendium/manual.css', 'text/css', 'main {}'],
    ['/compendium/art/cover.svg', 'image/svg+xml', '<svg/>'],
  ]) {
    const response = await fetch(origin + path)
    expect(response.status, path).toBe(200)
    expect(response.headers.get('content-type')).toContain(type)
    expect(response.headers.get('cache-control')).toContain('no-cache')
    expect(await response.text()).toBe(content)
    const etag = response.headers.get('etag')
    expect(etag).toBeTruthy()
    const cached = await fetch(origin + path, { headers: { 'If-None-Match': etag } })
    expect(cached.status, path).toBe(304)
    expect(await cached.text()).toBe('')
  }
  const changed = await fetch(origin, { headers: { 'If-None-Match': 'W/"previous-release"' } })
  expect(changed.status).toBe(200)
  expect(await changed.text()).toBe(sheet)
})

test('gzip negotiation respects explicit exclusions and preserves the response body', async () => {
  for (const [accept, encoding] of [['br, gzip', 'gzip'], ['gzip;q=0, *;q=1', null], ['identity', null]]) {
    const response = await fetch(origin, { headers: { 'Accept-Encoding': accept } })
    expect(response.headers.get('vary')).toMatch(/accept-encoding/i)
    expect(response.headers.get('content-encoding'), accept).toBe(encoding)
    expect(await response.text()).toBe(sheet)
  }
  const rejected = await fetch(origin, { headers: { 'Accept-Encoding': '*;q=0' } })
  expect(rejected.status).toBe(406)
})

test('old tabs can still load immutable chunks while unversioned content stays current', async () => {
  for (const [file, type, content] of [
    ['skills-BKzBuI-p.js', 'javascript', 'current'],
    ['skills-ABcd1234.js', 'javascript', 'previous'],
    ['style-Ccm5RSNm.css', 'text/css', 'body {}'],
  ]) {
    const response = await fetch(origin + '/assets/' + file)
    expect(response.headers.get('cache-control')).toContain('immutable')
    expect(response.headers.get('content-type')).toContain(type)
    expect(await response.text()).toBe(content)
  }
  for (const path of ['/compendium/obsolete.html', '/compendium/not-a-page.html', '/assets/missing.js', '/unknown', '/private.json',
    '/compendium/%', '/assets/..%2Fprivate.json', '/compendium/..%5Cprivate.json']) {
    expect((await fetch(origin + path)).status, path).toBe(404)
  }
})

test('the combined host keeps JSON routing and rejects non-GET requests before dispatch', async () => {
  expect(await (await fetch(origin + '/api/health')).json()).toEqual({ status: 'ok' })
  const missing = await fetch(origin + '/api/unknown')
  expect(missing.status).toBe(404)
  expect(await missing.json()).toEqual({ error: 'Not found' })
  const catalog = '/api/compendium/equipment'
  const original = readFileSync(customFile)
  const response = await fetch(origin + catalog, { headers: { 'Accept-Encoding': 'gzip' } })
  expect(response.headers.get('content-encoding')).toBe('gzip')
  expect(response.headers.get('cache-control')).toBe('no-store')
  const before = await response.json()
  expect(before.items.length).toBeGreaterThan(0)
  for (const path of ['/', '/assets/skills-BKzBuI-p.js', '/compendium', '/compendium/', catalog, '/unknown']) {
    for (const method of ['HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH', 'DELETE']) {
      const response = await fetch(origin + path, { method, redirect: 'manual' })
      expect(response.status, method + ' ' + path).toBe(405)
      expect(response.headers.get('allow')).toBe('GET')
    }
  }
  expect(await (await fetch(origin + catalog)).json()).toEqual(before)
  expect(readFileSync(customFile).equals(original)).toBe(true)
})

test('CONNECT bypasses the normal Node request handler but still receives 405', async () => {
  const client = request(origin, { method: 'CONNECT', path: 'localhost:443' })
  const connected = once(client, 'connect')
  client.end()
  const [response, socket] = await connected
  socket.destroy()
  expect(response.statusCode).toBe(405)
  expect(response.headers.allow).toBe('GET')
})
