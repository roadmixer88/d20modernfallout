// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { fullAttack, shieldHandBlock } from '../../../packages/rules/paired-attacks.js'
import { loadEquipmentCatalog } from '../../../packages/compendium/equipment-catalog.js'
import { gaussId, plasmaId, resolvePrototype } from '../../../packages/rules/prototype-gear.js'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { weaponProfile } from './views/attack-profiles.jsx'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { click, changeValue, render } from './test-dom.js'

const shield = { id: 'shield', name: 'Improvised shield', quantity: 1, shieldHeld: true, weight: '7 lb' }
const rifle = { id: 'rifle', name: 'Scout rifle', weaponGroup: 'longarm', size: 'Medium', attackType: 'Ranged', damage: '2d8' }
const blade = { id: 'blade', name: 'Blade', size: 'Small', attackType: 'Melee', damage: '1d4' }
const actor = { ...sampleCharacter, id: 'guard', created: true, species: 'Human', attacks: [rifle, blade],
  armor: [], inventory: [shield], feats: [], specialAbilities: [] }

test('Shield hand · Overview and Combat block both-hand attacks and pairing while preserving alternatives (Apocalypse p. 27)', async () => {
  saveCharacter(localStorage, actor)
  expect(loadCharacter(localStorage).inventory[0].shieldHeld).toBe(true)
  const root = render(<CharacterSheet />)
  const button = name => root.querySelector('[aria-label="Roll ' + name + ' attack"]')
  const panel = () => root.querySelector('.paired-attacks').closest('details')
  expect(button('Scout rifle')).toBeNull()
  expect(button('Blade').disabled).toBe(false)
  click(panel().querySelector('summary'))
  expect(panel().textContent).toContain('Release the improvised shield')
  const [primary, off] = panel().querySelectorAll('select')
  changeValue(primary, 'blade')
  expect(panel().querySelector('[aria-label^="Roll Primary"]').disabled).toBe(false)
  changeValue(off, 'unarmed')
  changeValue(root.querySelector('#section'), 'combat')
  expect(button('Scout rifle')).toBeNull()
  expect(button('Blade').disabled).toBe(false)
  click(panel().querySelector('summary'))
  expect(panel().textContent).toContain('Choose no off-hand weapon')
  expect(panel().querySelector('[aria-label^="Roll Off hand"]')).toBeNull()
  changeValue(panel().querySelectorAll('select')[1], '')
  changeValue(panel().querySelector('select'), 'unarmed')
  expect(panel().querySelector('[aria-label^="Roll Primary"]').disabled).toBe(false)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  click(root.querySelector('#gear-row-shield summary'))
  click(root.querySelector('[name=shieldHeld]'))
  expect(loadCharacter(localStorage).inventory[0].shieldHeld).toBeFalsy()
  changeValue(root.querySelector('#section'), 'combat')
  expect(button('Scout rifle').disabled).toBe(false)
})

test('Shield hand · legacy grip choices cannot bypass known two-handed or double use', () => {
  const unknown = { ...blade, name: 'Recovered blade', size: undefined }
  saveCharacter(localStorage, { ...actor, attacks: [unknown] })
  const root = render(<CharacterSheet />)
  const select = root.querySelector('.paired-attacks option[value=two]').parentElement
  const attack = () => root.querySelector('[aria-label="Roll Recovered blade attack"]')
  expect(attack()).toBeNull()
  changeValue(select, 'light')
  expect(attack().disabled).toBe(false)
  for (const grip of ['two', 'double']) {
    changeValue(select, grip)
    expect(attack()).toBeNull()
  }
  for (const weapon of [rifle, { ...blade, name: 'Chain' }, { ...blade, twoHanded: true }, { ...blade, size: 'Large' }]) {
    expect(fullAttack(actor, { weapon, use: 'one' }).error).toContain('shield')
    expect(weaponProfile(actor, { size: 'medium' }, null, weapon).attack.modifier).toBeNull()
  }
  expect(shieldHandBlock({ ...actor, inventory: [{ ...shield, shieldHeld: false }] }, rifle)).toBeUndefined()
})

test('Shield hand · natural attacks and Extra Arms retain their own uses (Future pp. 206, 209, FALLOUT-54)', () => {
  const arms = { ...actor, mutations: [{ name: 'Extra Arms' }] }
  expect(shieldHandBlock(arms, rifle)).toBeUndefined()
  expect(shieldHandBlock(arms, blade, 'medium', 'light', true)).toBeUndefined()
  expect(fullAttack(arms, { weapon: rifle }, { weapon: blade }).error).toContain('Longarms')
  const tentacle = { ...actor, mutations: [{ name: 'Tentacle' }] }
  expect(shieldHandBlock(tentacle, rifle)).toContain('shield')
  expect(shieldHandBlock(tentacle, { id: 'natural-tentacle' })).toBeUndefined()
})

test('Shield hand · Gear protects Gauss ammunition, allows plasma and respects Extra Arms', async () => {
  const catalog = loadEquipmentCatalog().items
  const gun = { id: 'gauss', name: 'Gauss rifle (Future Tech)', catalogId: gaussId,
    stockUnit: 'weapon', quantity: 1, loaded: 3, capacity: 20 }
  const grenade = { id: 'burst', name: 'Plasma grenade (Future Tech)', catalogId: plasmaId, quantity: 1 }
  saveCharacter(localStorage, { ...actor, inventory: [shield, gun, grenade] })
  const open = async key => {
    const root = render(<CharacterSheet key={key} loadCatalog={async () => catalog} />)
    await act(async () => changeValue(root.querySelector('#section'), 'gear'))
    const row = root.querySelector('#gear-row-gauss')
    click(row.querySelector('summary'))
    changeValue(row.querySelector('select'), 'ordinary')
    return label => [...root.querySelectorAll('button')].find(button => button.textContent === label)
  }
  const first = await open('guard')
  expect(first('Resolve Gauss shot').disabled).toBe(true)
  click(first('Resolve Gauss shot'))
  expect(resolvePrototype(actor, null, gun, { target: 'miss' }).error).toContain('shield')
  click(first('Spend grenade and roll burst'))
  const saved = loadCharacter(localStorage)
  expect(saved.inventory[1].loaded).toBe(3)
  expect(saved.inventory[2].quantity).toBe(0)
  saveCharacter(localStorage, { ...saved, mutations: [{ name: 'Extra Arms' }] })
  const next = await open('arms')
  click(next('Resolve Gauss shot'))
  expect(loadCharacter(localStorage).inventory[1].loaded).toBe(2)
})
