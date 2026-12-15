import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { sheetInputs } from '../packages/compendium/sheet-records.js'
import * as full from './web-projection-fixture.js'

// Retain the project's production transforms. Only the test entry and output
// layout differ, so the whole module can run in memory without a web server.
const { output } = await build({
  logLevel: 'error',
  build: {
    write: false, copyPublicDir: false,
    rollupOptions: {
      input: fileURLToPath(new URL('./web-projection-fixture.js', import.meta.url)),
      preserveEntrySignatures: 'strict',
      output: { manualChunks: () => undefined },
    },
  },
})
const entry = output.find(item => item.type === 'chunk' && item.isEntry)
assert.deepEqual(entry.imports, [])
for (const file of Object.keys(sheetInputs)) {
  assert(Object.keys(entry.modules).some(id => id.endsWith('/' + file + '?sheet')), 'Fixture missed projection of ' + file)
}
const projected = await import('data:text/javascript;base64,' + Buffer.from(entry.code).toString('base64'))
for (const [name, records] of Object.entries(full.catalogs)) {
  assert.deepEqual(projected.catalogs[name], records, 'Catalog mismatch in ' + name)
}

const sample = full.sheet(null)
assert.deepEqual(projected.sheet(null), sample, 'Offline sample changed')
const { startingSpecies, startingBackgrounds } = full.catalogs.creation
for (const origin of [...startingSpecies, ...startingBackgrounds]) {
  const field = startingSpecies.includes(origin) ? 'species' : 'background'
  const character = { ...sample.character, [field]: origin.name }
  assert.deepEqual(projected.options(character), full.options(character), 'Options changed for ' + origin.id)
}

const hero = {
  ...sample.character, created: true, id: 'saved', species: 'Human', background: 'Outsider',
  inventory: [...sample.character.inventory, { id: 'starter', name: full.catalogs.gear.STARTING_GEAR_ITEMS['hand-axe'].name }],
  equipped: { weaponIds: ['starter'], armorId: 'legacy-1' },
  skillModifiers: { 'core.skill.survival': [{ source: 'Fixture', amount: 2 }] },
}
const raw = JSON.stringify({ activeId: hero.id, characters: [hero] })
const restored = full.sheet(raw)
assert.equal(restored.character.id, hero.id)
assert(restored.equipment.weapons.some(row => row.equipped))
assert(restored.checks.some(row => row.skill.id === 'core.skill.survival' && row.totals.manual.length && row.result.roll))
assert.deepEqual(projected.sheet(raw), restored, 'Restored sheet changed')
console.log('Matched full catalogs, origin options, offline sample, restored gear, modifiers, activations and rolls.')
