// @vitest-environment jsdom
import React, { act } from 'react'
import { test, expect } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { firearmProfile, normalizePl7, pl7Firearms } from '../../../packages/compendium/pl7-firearms.js'
import { transferPl7 } from '../../../packages/rules/pl7-firearms.js'
import { restoreInventory } from './character-inventory.js'
import { fireWeapon } from '../../../packages/rules/firearms.js'

const go = (root, section) => act(async () => changeValue(root.querySelector('#section'), section))
const read = () => loadCharacter(localStorage).inventory
const tag = model => ({ model, designation: 'Echo', approved: true })
const hero = { ...sampleCharacter, created: true, id: 'pl7', species: 'Human', inventory: [], attacks: [], armor: [],
  feats: [{ name: 'Personal Firearms Proficiency' }, { name: 'Double Tap' }], conditions: [], specialAbilities: [] }

async function acquire(gun, ammo) {
  saveCharacter(localStorage, hero)
  const root = render(<CharacterSheet key="record" />)
  await go(root, 'gear')
  const panel = root.querySelector('.pl7-firearms')
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name="' + key + '"]')
  for (const model of [gun, ammo]) {
    changeValue(field('model'), model)
    click(field('approved'))
    changeValue(field('designation'), 'Echo ' + model)
    expect(field('approved').checked).toBe(false)
    click(field('approved'))
    click([...panel.querySelectorAll('button')].find(button => button.textContent === 'Record item'))
  }
  expect(read()).toHaveLength(2)
  expect(read()[0].loaded).toBe(0)
  click(root.querySelector('[aria-label="Equip ' + gun + '"]'))
  const panelLoad = root.querySelector('.pl7-reload')
  click(panelLoad.querySelector('[name=confirmed]'))
  click(panelLoad.querySelector('button'))
  expect(read()[1].quantity).toBe(0)
  return root
}

test.each([
  ['Plasma pistol', 'Power pack', 50, 'Double Tap', 2],
  ['Plasma rifle', 'Power pack', 50, 'Autofire', 10],
  ['Rail gun', 'Rail gun shards', 20, 'Double Tap', 2],
])('PL7 firearms · issue, load and fire %s then return only unspent ammunition after reload', async (gun, ammo, count, mode, cost) => {
  const root = await acquire(gun, ammo)
  expect(read()[0].loaded).toBe(count)
  await go(root, 'combat')
  const modes = [...root.querySelectorAll('select')].find(s => s.textContent.includes('Double Tap'))
  expect(modes.textContent.includes('Autofire')).toBe(gun === 'Plasma rifle')
  changeValue(modes, mode)
  click(root.querySelector('[aria-label="Roll ' + gun + ' attack"]'))
  expect(read()[0].loaded).toBe(count - cost)
  const next = render(<CharacterSheet key="reload" />)
  await go(next, 'gear')
  const panel = next.querySelector('.pl7-reload')
  click(panel.querySelector('[name=confirmed]'))
  click(panel.querySelector('button'))
  expect(read()[0].loaded).toBe(0)
  expect(read()[1].quantity).toBe(count - cost)
  click(panel.querySelector('[name=confirmed]'))
  click(panel.querySelector('button'))
  expect(read()[0].loaded).toBe(count - cost)
  expect(read()[1].quantity).toBe(0)
})

test('PL7 firearms · Table 3–11, FUTURE-37 and legacy names', () => {
  expect(pl7Firearms.map(r => [r.name, r.damage, r.damageType, r.rangeIncrementFeet, r.weightLb, r.purchaseDC, r.restriction])).toEqual([
    ['Plasma pistol', '2d10', 'Fire', 40, 3, 17, 'Lic (+1)'],
    ['Plasma rifle', '3d10', 'Fire', 80, 8, 19, 'Res (+2)'],
    ['Rail gun', '3d12', 'Ballistic', 100, 18, 24, 'Mil (+3)'],
  ])
  expect(pl7Firearms.every(row => row.proficiency === 'Personal Firearms Proficiency' && row.critical === 20)).toBe(true)
  expect(firearmProfile({ name: 'Rail gun' })).toBeUndefined()
  expect(normalizePl7({ pl7Weapon: { ...tag('Plasma pistol'), approved: false } }).row).toBeUndefined()
  expect(normalizePl7({ pl7Supply: tag('Power pack'), quantity: 51 }).row).toBeUndefined()
  expect(normalizePl7({ id: 'missing', pl7Supply: tag('Power pack') }).row).toBeUndefined()
  expect(normalizePl7({ pl7Weapon: tag('Rail gun'), quantity: 0 }).row).toBeUndefined()
  expect(normalizePl7({ quantity: 50 }, { id: 'spent', pl7Supply: tag('Power pack'), quantity: 0 }).row.quantity).toBe(0)
})

test('PL7 firearms · no cross-loading, refills while disabled or shots past empty', () => {
  const gun = { ...normalizePl7({ pl7Weapon: tag('Rail gun') }).row, id: 'gun' }
  const lot = { ...normalizePl7({ pl7Supply: tag('Rail gun shards') }).row, id: 'lot' }
  const transfer = (source, changes = {}, ready = false) => transferPl7({ ...hero, inventory: [gun, source], ...changes },
    'gun', { sourceId: 'lot', ready })
  for (const source of [{ ...lot, carryStatus: 'stored' }, { ...lot, pl7Supply: tag('Power pack') },
    { id: 'lot', name: 'MFC', quantity: 20 }]) expect(transfer(source).error).toBeTruthy()
  expect(transfer(lot, { hp: 0 }).error).toBeTruthy()
  expect(transfer(lot, { hp: 0 }, true).changes.abilityUses['round:disabled-action']).toBe(1)
  const filled = transfer(lot, { hp: 0, feats: [{ name: 'Quick Reload' }] }, true)
  expect(filled.changes).toBeUndefined()
  const empty = fireWeapon({ ...hero, inventory: filled.inventory }, { id: 'gun', rounds: 20 })
  expect(fireWeapon(empty, { id: 'gun', rounds: 1 })).toBeNull()
})

test('PL7 firearms · preserve only a unique matching depleted source on restore', () => {
  const gun = { id: 'p', pl7Weapon: tag('Plasma pistol'), loaded: 12, pl7SourceId: 'a' }
  const pack = { id: 'a', pl7Supply: tag('Power pack'), quantity: 0 }
  expect(restoreInventory([gun, pack])[0].loaded).toBe(12)
  for (const rows of [[], [pack, pack], [{ ...pack, quantity: 50 }],
    [{ ...pack, pl7Supply: tag('Rail gun shards') }], [pack, { ...gun, id: 'second' }]]) {
    const items = restoreInventory([gun, ...rows])
    expect(items.filter(row => row.pl7Weapon).every(row => row.loaded === 0 && !row.pl7SourceId)).toBe(true)
    expect(items[1]?.quantity).toBe(rows[0]?.quantity)
  }
})

test('PL7 firearms · changing reserves resets readiness and stored supplies retain their designation', async () => {
  const weapon = { id: 'rail', pl7Weapon: tag('Rail gun'), loaded: 0 }
  const lot = { id: 'first', pl7Supply: tag('Rail gun shards'), quantity: 20 }
  saveCharacter(localStorage, { ...hero, inventory: [weapon, lot,
    { ...lot, id: 'second', pl7Supply: { ...lot.pl7Supply, designation: 'Bravo' } }] })
  const root = render(<CharacterSheet key="lots" />)
  await go(root, 'gear')
  const panel = root.querySelector('.pl7-reload')
  const field = name => panel.querySelector('[name="' + name + '"]')
  click(field('ready'))
  click(field('confirmed'))
  changeValue(field('sourceId'), 'second')
  expect(field('ready').checked).toBe(false)
  expect(field('confirmed').checked).toBe(false)
  click(field('confirmed'))
  click(panel.querySelector('button'))
  changeValue(root.querySelector('#gear-row-second select'), 'stored')
  expect(panel.textContent).toContain('original reserve · Bravo')
  expect(read()[0].loaded).toBe(20)
})
