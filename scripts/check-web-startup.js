import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { JSDOM } from 'jsdom'
import { build } from 'vite'
import { sheetInputs } from '../packages/compendium/sheet-records.js'

const deferred = [
  'pages/character-creation.jsx',
  'views/campaign.jsx',
  'views/combat.jsx',
  'views/equipment-catalog.jsx',
  'views/gear.jsx',
  'views/progression.jsx',
  'views/rules-compendium.jsx',
  'views/skills.jsx',
]
const { output } = await build({ logLevel: 'error', build: { write: false, copyPublicDir: false } })
const chunks = new Map(output.filter(item => item.type === 'chunk').map(chunk => [chunk.fileName, chunk]))
const initial = new Set([...chunks.values()].filter(chunk => chunk.isEntry).map(chunk => chunk.fileName))
const html = output.find(item => item.fileName === 'index.html')
const document = JSDOM.fragment(html.source)
for (const tag of document.querySelectorAll('link[rel~="modulepreload"],script[type="module"][src]')) {
  const url = new URL(tag.getAttribute('href') ?? tag.getAttribute('src'), 'http://localhost/')
  initial.add(url.pathname.slice(1))
}

// Set iteration visits newly added static imports, including shared dependencies, once.
let gzipBytes = 0
const eagerScreens = []
const rulesInputs = []
for (const name of initial) {
  const chunk = chunks.get(name)
  assert(chunk, 'Unexpected startup module ' + name)
  for (const dependency of chunk.imports) initial.add(dependency)
  gzipBytes += gzipSync(chunk.code).length
  for (const id of Object.keys(chunk.modules)) {
    if (deferred.some(screen => id.endsWith('/apps/web/src/' + screen))) eagerScreens.push(id)
    if (id.includes('/rules/') && id.split('?')[0].endsWith('.json')) rulesInputs.push(id.split('/rules/').at(-1))
  }
}
console.log(JSON.stringify({ initial: [...initial], gzipBytes, eagerScreens, rulesInputs: rulesInputs.sort() }))
assert(initial.size > 0, 'Missing startup JavaScript')
assert.deepEqual(eagerScreens, [], 'Deferred screen modules loaded on startup')
for (const file of Object.keys(sheetInputs)) {
  const source = 'converted/' + file
  const imports = rulesInputs.filter(id => id.split('?')[0] === source)
  assert.deepEqual(imports, [source + '?sheet'], 'Expected only the sheet projection of ' + source)
}
// Keep at least 10% of the Phase 2 startup payload (280,984 gzip bytes) off the critical path.
assert(gzipBytes <= 252885, 'Startup JavaScript exceeds 252,885 gzip bytes')
