// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { carrying } from '../../../packages/rules/carrying.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'

const gun = id => ({ id, name: 'Test pistol', quantity: 1, loaded: 0, capacity: 5,
  customEquipment: { name: 'Test pistol', stockUnit: 'weapon', kind: 'firearm', ammunition: '9mm',
    damageType: 'Ballistic', magazineCapacity: 5, damage: '2d6', rateOfFire: 'S', weightLb: 2,
    weaponGroup: 'handgun', size: 'Small', proficiency: 'Personal Firearms Proficiency' } })
const saved = () => loadCharacter(localStorage)
const item = id => saved().inventory.find(row => row.id === id)
const lots = () => saved().inventory.filter(row => row.futureLot)
const go = async (root, section) => act(async () => changeValue(root.querySelector('#section'), section))
const field = (scope, name) => scope.querySelector('[name="' + name + '"]')
const submit = scope => click(scope.querySelector('button'))

async function gear(key, inventory) {
  if (inventory) saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'tester', species: 'Human',
    inventory, attacks: [], armor: [], equipped: { weaponIds: ['a'] } })
  const root = render(<CharacterSheet key={key} loadCatalog={async () => []} />)
  await go(root, 'gear')
  return root
}

function purchase(root, type, caliber, weight, count = 1) {
  const panel = root.querySelector('details.future-gear')
  if (!panel.open) click(panel.querySelector('summary'))
  changeValue(field(panel, 'type'), type)
  const price = { Deflecting: '12 · Lic (+1)', 'Plasma-coated': '13 · Res (+2)', Seeker: '15 · Res (+2)' }
  expect(panel.textContent).toContain('20 rounds per lot · Purchase DC ' + price[type])
  changeValue(field(panel, 'caliber'), caliber)
  changeValue(field(panel, 'designation'), 'Vault 9')
  changeValue(field(panel, 'lots'), String(count))
  changeValue(field(panel, 'weight'), weight)
  const approved = field(panel, 'approved')
  const before = lots().length
  if (approved.checked) click(approved)
  submit(panel)
  expect(lots()).toHaveLength(before)
  click(approved)
  submit(panel)
  expect(lots()).toHaveLength(before + 1)
  return lots().at(-1)
}

function controls(root, id) {
  const row = root.querySelector('#gear-row-' + id)
  if (!row.open) click(row.querySelector('summary'))
  return row.querySelector('.future-load')
}

function transfer(root, id, sourceId, count) {
  const panel = controls(root, id)
  if (sourceId) {
    changeValue(field(panel, 'sourceId'), sourceId)
    changeValue(field(panel, 'rounds'), String(count))
  }
  const confirm = field(panel, 'confirmed')
  if (!confirm.checked) click(confirm)
  submit(panel)
}

test('Future gear · acquired Seeker rounds survive reload, fire once and return to the original reserve (Future Table 3-13)', async () => {
  let root = await gear('buy', [gun('a'), gun('b')])
  const lot = purchase(root, 'Seeker', '9mm', '0.125', 2)
  expect(lot.quantity).toBe(40)
  expect(carrying(saved())).toMatchObject({ weight: 9, unknown: 0 })
  transfer(root, 'a', lot.id, 6)
  expect(item(lot.id).quantity).toBe(40)
  expect(item('a').loaded).toBe(0)
  transfer(root, 'a', lot.id, 5)
  expect(item(lot.id).quantity).toBe(35)
  expect(item('b').loaded).toBe(0)
  root = await gear('loaded')
  expect(item('a')).toMatchObject({ loaded: 5, futureLoad: { type: 'Seeker' } })
  expect(carrying(saved())).toMatchObject({ weight: 9, unknown: 0 })
  await go(root, 'combat')
  click(root.querySelector('[aria-label="Roll Test pistol attack"]'))
  expect(item('a').loaded).toBe(4)
  root = await gear('fired')
  transfer(root, 'a')
  expect(item('a').futureLoad).toBeUndefined()
  expect(item('a').loaded).toBe(0)
  expect(item(lot.id).quantity).toBe(39)
  expect(carrying(saved())).toMatchObject({ weight: 8.875, unknown: 0 })
})

test('Future gear · Plasma-coated and Deflecting loads stay separate on duplicate weapons with unknown weights', async () => {
  let root = await gear('both', [gun('a'), gun('b')])
  const plasma = purchase(root, 'Plasma-coated', '9mm', '')
  const deflect = purchase(root, 'Deflecting', '9mm', '')
  transfer(root, 'b', plasma.id, 3)
  transfer(root, 'a', deflect.id, 2)
  root = await gear('restore')
  expect(item('b')).toMatchObject({ loaded: 3, futureLoad: { type: 'Plasma-coated' } })
  expect(item('a')).toMatchObject({ loaded: 2, futureLoad: { type: 'Deflecting' } })
  expect(carrying(saved()).unknown).toBeGreaterThan(2)
  transfer(root, 'b')
  expect(item(plasma.id).quantity).toBe(20)
  expect(item(deflect.id).quantity).toBe(18)
  expect(item('a').loaded).toBe(2)
})

test('Future gear · mismatched calibers and unknown legacy loads cannot spend a reserve', async () => {
  const legacy = gun('b')
  delete legacy.loaded
  const root = await gear('legacy', [gun('a'), legacy])
  const wrong = purchase(root, 'Seeker', '.45', '0.1')
  const matching = purchase(root, 'Deflecting', '9mm', '0.1')
  const sources = field(controls(root, 'a'), 'sourceId')
  expect(sources.options[0].textContent).toContain('wrong caliber')
  expect([...sources.options].map(o => o.value)).toContain(matching.id)
  transfer(root, 'a', wrong.id, 2)
  expect(controls(root, 'a').textContent).toContain('matching caliber')
  expect(item('a').loaded).toBe(0)
  const old = controls(root, 'b')
  expect(old.textContent).toContain('Record an empty magazine')
  expect(old.querySelector('button')).toBeNull()
  expect(item('b').loaded).toBeUndefined()
  expect(lots().map(row => row.quantity)).toEqual([20, 20])
})
