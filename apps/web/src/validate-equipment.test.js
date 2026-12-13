import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { serializeEquipment } from './custom-equipment.js'
import { loadEquipmentCatalog } from '../../../packages/compendium/equipment-catalog.js'
import { equipmentLoadout } from './equipment.js'
import { restoreInventory } from './character-inventory.js'

const script = fileURLToPath(new URL('../../../scripts/validate-equipment.js', import.meta.url))
// The CLI checks the live campaign catalog, which can already contain these names.
const suffix = randomUUID().toUpperCase()
const weapon = { name: `Blue moon ${suffix}`, stockUnit: 'weapon', kind: 'melee', damage: '1d6', progressLevel: '0–4' }
const armor = { name: `Moon shell ${suffix}`, stockUnit: 'armor', kind: 'armor', category: 'light',
  weightLb: 0, equipmentBonus: 1, nonproficientBonus: 0, armorPenalty: -1, dr: 0 }
let directory
beforeEach(() => { directory = mkdtempDisposableSync(join(tmpdir(), 'gear-review-')) })
afterEach(() => directory.remove())

function run(...args) {
  return spawnSync(process.execPath, [script, ...args], { cwd: directory.path, encoding: 'utf8' })
}

function file(name, contents) {
  writeFileSync(join(directory.path, name), contents)
  return name
}

// Exercise the real CLI and stdin with a disposable destination.
function catalogCommand(...args) {
  const code = `import { main } from ${JSON.stringify(pathToFileURL(script).href)}
    process.exitCode = await main(process.argv.slice(1), 'custom-equipment.json')`
  return [process.execPath, ['--input-type=module', '-e', code, '--', ...args]]
}

function append(input, ...args) {
  return spawnSync(...catalogCommand('--append', ...args), { cwd: directory.path, encoding: 'utf8', input, timeout: 5000 })
}

function update(input, ...args) {
  return spawnSync(...catalogCommand('--update', ...args), { cwd: directory.path, encoding: 'utf8', input, timeout: 5000 })
}

test('update previews changes and keeps a renamed item linked to an existing equipped row', () => {
  const id = 'homebrew.armor.original'
  const first = { ...weapon, id: 'homebrew.weapon.other' }
  const original = { ...armor, id, name: 'Original', description: 'Old notes' }
  const path = join(directory.path, file('custom-equipment.json', JSON.stringify([first, original])))
  const saved = [{ id: 'row-1', catalogId: id, name: original.name, stockUnit: 'armor', quantity: 1 }]
  const revised = { ...armor, name: 'Revised', dr: 4, speedFeet: 25 }
  const input = file('change.json', serializeEquipment(revised))
  const result = update('yes\n', id, input)
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toContain('description: "Old notes" -> (removed)')
  expect(result.stdout).toContain('speedFeet: (unset) -> 25')
  expect(result.stdout).toMatch(/name: "Original" -> "Revised"[\s\S]*dr: 0 -> 4[\s\S]*Saved inventory[\s\S]*\[y\/N\]/)
  const rows = JSON.parse(readFileSync(path, 'utf8'))
  expect(rows).toEqual([first, { id, ...JSON.parse(serializeEquipment(revised)).item }])
  const character = { inventory: restoreInventory(saved, []), equipped: { armorId: 'row-1', weaponIds: [] } }
  const loadout = equipmentLoadout(character, loadEquipmentCatalog(path).items)
  expect(loadout.armor[0]).toMatchObject({ equipped: true, profile: { id, name: 'Revised', dr: 4 } })
  expect(loadout.activeArmor).toMatchObject({ id: 'row-1', dr: 4 })
  expect(readFileSync(join(directory.path, input), 'utf8')).toBe(serializeEquipment(revised))
})

test('update accepts the same name, skips unchanged exports and leaves declined revisions untouched', () => {
  const id = 'homebrew.weapon.original'
  const original = JSON.stringify([{ ...weapon, id }])
  const path = join(directory.path, file('custom-equipment.json', original))
  const same = update('yes\n', id, file('same.json', serializeEquipment(weapon)))
  expect(same.stdout).toContain('No changes')
  expect(same.stdout).not.toContain('[y/N]')
  const change = file('new.json', serializeEquipment({ ...weapon, description: 'New notes' }))
  for (const input of ['no\n', '\n', '']) {
    expect(update(input, id, change).stdout).toContain('Nothing updated')
    expect(readFileSync(path, 'utf8')).toBe(original)
  }
  expect(update('y\n', id, change).status).toBe(0)
  expect(loadEquipmentCatalog(path).byId.get(id).description).toBe('New notes')
})

test('update rejects unknown or built-in targets, duplicate names, type switches and invalid options', () => {
  const id = 'homebrew.armor.old'
  const original = JSON.stringify([{ ...armor, id }, { ...weapon, id: 'homebrew.weapon.other' }])
  const path = join(directory.path, file('custom-equipment.json', original))
  const valid = file('valid.json', serializeEquipment({ ...armor, dr: 2 }))
  for (const args of [
    ['homebrew.armor.missing', valid], ['fallout.armor.leather-jacket', valid],
    [id, file('other.json', serializeEquipment(weapon))], [id, file('bad.json', '{')],
    [id, file('taken.json', serializeEquipment({ ...armor, name: weapon.name }))],
    [id, file('builtin.json', serializeEquipment({ ...armor, name: 'Club' }))],
  ]) {
    const result = update('yes\n', ...args)
    expect(result.status).toBe(1)
    expect(result.stdout).not.toContain('[y/N]')
  }
  for (const args of [[], [valid, valid], ['--json', valid], ['--catalog', valid], ['--append', valid], ['--update', id, valid]]) {
    expect(update('yes\n', id, ...args).status).toBe(2)
  }
  expect(readFileSync(path, 'utf8')).toBe(original)
}, 15000)

test('append shows the reviewed batch before confirmation, preserves prior IDs and validates the result', () => {
  const previous = { ...weapon, name: 'Old entry', id: 'homebrew.weapon.old' }
  const path = join(directory.path, file('custom-equipment.json', JSON.stringify([previous])))
  const first = file('first.json', serializeEquipment(weapon))
  const second = file('second.json', serializeEquipment(armor))
  const result = append('YES\n', first, second)
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toMatch(/Weight missing[\s\S]*Blue moon[\s\S]*Moon shell[\s\S]*\[y\/N\][\s\S]*Appended 2/)
  const saved = JSON.parse(readFileSync(path, 'utf8'))
  expect(saved[0]).toEqual(previous)
  expect(saved[1]).toMatchObject(weapon)
  expect(saved[2]).toMatchObject(armor)
  expect(loadEquipmentCatalog(path).custom).toHaveLength(3)
  expect(readFileSync(join(directory.path, first), 'utf8')).toBe(serializeEquipment(weapon))
  const duplicate = append('yes\n', first)
  expect(duplicate.status).toBe(1)
  expect(duplicate.stderr).toContain('Duplicate name')
  expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual(saved)
  expect(readdirSync(directory.path)).toEqual(['custom-equipment.json', first, second])
})

test('append requires explicit approval and refuses invalid batches or incompatible options', () => {
  const path = join(directory.path, file('custom-equipment.json', '[ ]\n'))
  const valid = file('good.json', serializeEquipment(armor))
  for (const input of ['no\n', '\n', '', 'maybe\n']) {
    const result = append(input, valid)
    expect(result.stdout).toContain('Nothing appended')
    expect(readFileSync(path, 'utf8')).toBe('[ ]\n')
  }
  const invalid = append('y\n', valid, file('bad.json', '{'))
  expect(invalid.status).toBe(1)
  expect(invalid.stdout).not.toContain('[y/N]')
  expect(append('y\n', '--json', valid).status).toBe(2)
  expect(append('y\n', '--catalog', valid).status).toBe(2)
  expect(readFileSync(path, 'utf8')).toBe('[ ]\n')
}, 15000)

test.each(['--append', '--update'])('%s does not overwrite edits during review', async mode => {
  const id = 'homebrew.weapon.old'
  const path = join(directory.path, file('custom-equipment.json', JSON.stringify([{ ...weapon, name: 'Old', id }])))
  const args = mode === '--update' ? [mode, id] : [mode]
  const child = spawn(...catalogCommand(...args, file('gear.json', serializeEquipment(weapon))), { cwd: directory.path })
  const closed = once(child, 'close')
  let output = ''
  let errors = ''
  child.stderr.on('data', chunk => { errors += chunk })
  child.stdout.on('data', chunk => {
    output += chunk
    if (output.includes('[y/N]') && !child.stdin.writableEnded) {
      writeFileSync(path, '[ ]\n')
      child.stdin.end('yes\n')
    }
  })
  expect((await closed)[0]).toBe(1)
  expect(errors).toContain('Catalog changed during review')
  expect(readFileSync(path, 'utf8')).toBe('[ ]\n')
  expect(readdirSync(directory.path)).toEqual(['custom-equipment.json', 'gear.json'])
})

test('validates Gear exports without changing files and distinguishes missing from zero weight', () => {
  const files = [weapon, armor].map(item => file(item.name + '.json', serializeEquipment(item)))
  const result = run('--json', ...files)
  expect(result.status).toBe(0)
  const [first, second] = JSON.parse(result.stdout)
  expect(first.item).toMatchObject(weapon)
  expect(first.warnings[0]).toContain('Weight missing')
  expect(second.item).toMatchObject(armor)
  expect(second.warnings).toEqual([])
  expect(readdirSync(directory.path)).toEqual(files)
  expect(readFileSync(join(directory.path, files[0]), 'utf8')).toEqual(serializeEquipment(weapon))
})

test('reports each bad input, conflicting metadata and catalog or batch duplicates', () => {
  const text = serializeEquipment(weapon)
  const invalid = ['{', text.replace('"version": 1', '"version": 2'), text.replace('1d6', 'bad'),
    text.replace('Melee', 'Ranged'), text.replace('"item": {', '"item": {"id":"fake",'),
    text.padEnd(65537), serializeEquipment({ ...weapon, name: '  club  ' }),
    serializeEquipment({ ...weapon, name: 'Large Bolt-Action Hunting Rifle' })]
  const result = run('--json', 'absent.json', ...invalid.map((body, i) => file(i + '.json', body)),
    file('valid.json', text), file('duplicate.json', text.replace('Blue moon', 'BLUE   MOON')))
  expect(result.status).toBe(1)
  const entries = JSON.parse(result.stdout)
  expect(entries).toHaveLength(invalid.length + 3)
  expect(entries.filter(entry => entry.valid).map(entry => entry.file)).toEqual(['valid.json'])
  expect(entries.at(-1).error).toContain('valid.json')
})

test('gives readable review output and distinguishes usage errors', () => {
  expect(run().status).toBe(2)
  expect(run('--help').status).toBe(0)
  const result = run(file('gear.json', serializeEquipment(weapon)))
  expect(result.stdout).toContain('VALID')
  expect(result.stdout).toContain(weapon.name)
})

test('CLI output can be pasted into the catalog, retrieved by ID and equipped without matching free-form names', () => {
  const entries = [weapon, armor].map((item, index) => {
    const result = run(file(index + '.json', serializeEquipment(item)))
    expect(result.status).toBe(0)
    return JSON.parse(result.stdout.slice(result.stdout.indexOf('{')))
  })
  const path = file('approved.json', JSON.stringify(entries))
  const check = run('--catalog', '--json', path)
  expect(check.status).toBe(0)
  expect(JSON.parse(check.stdout)).toEqual([{ valid: true, count: 2 }])
  const { items, byId, custom } = loadEquipmentCatalog(join(directory.path, path))
  expect(custom).toHaveLength(2)
  for (const entry of entries) {
    expect(entry.id).toMatch(/^homebrew\./)
    expect(byId.get(entry.id)).toMatchObject({ ...entry, source: { file: 'GM-approved homebrew' } })
    expect(items).toContain(byId.get(entry.id))
  }
  const inventory = entries.map(({ id, name, stockUnit }) => ({ id: name, name, stockUnit, catalogId: id, quantity: 1 }))
  inventory.push({ id: 'unrelated', name: armor.name, quantity: 1 })
  const loadout = equipmentLoadout({ inventory, equipped: { weaponIds: [weapon.name], armorId: armor.name } }, items)
  expect(loadout.armor).toHaveLength(1)
  expect(loadout.activeArmor).toMatchObject({ name: armor.name, weightLb: 0 })
  expect(loadout.weapons[0]).toMatchObject({ equipped: true, profile: { attackType: 'Melee', damage: '1d6' } })
})

test('catalog checks reject malformed files, duplicate IDs and names, invalid stats and publication metadata', () => {
  const first = { ...weapon, id: 'homebrew.weapon.first' }
  const second = { ...armor, id: 'homebrew.armor.second' }
  for (const [patch, reason] of [
    [{ id: first.id }, /Duplicate ID/],
    [{ id: 'other' }, /stable ID/],
    [{ name: first.name.toUpperCase() }, /Duplicate name/],
    [{ name: '  LEATHER   JACKET ' }, /Duplicate name/],
    [{ dr: -1 }, /Invalid value/],
    [{ source: {} }, /Unexpected/],
  ]) {
    const path = file('bad.json', JSON.stringify([first, { ...second, ...patch }]))
    expect(() => loadEquipmentCatalog(join(directory.path, path))).toThrow(reason)
  }
  for (const text of ['{', '{}', '[null]']) {
    const result = run('--catalog', file('bad.json', text))
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('bad.json')
  }
})
