// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { equipmentLoadout } from './equipment.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { linkEquipment, prepareInventoryRow, restoreInventory } from './character-inventory.js'

const powered = { id: 'suit', name: 'Power Armor', quantity: 1 }
const mutant = { ...sampleCharacter, id: 'mutant', created: true, species: 'Super Mutant',
  armor: [{ id: 'old', name: 'Power Armor', inventoryId: 'suit' }], inventory: [powered], equipped: undefined,
  feats: [{ name: 'Armor Proficiency (powered)' }] }
const deathclaw = { ...mutant, species: 'Deathclaw', feats: [{ name: 'Armor Proficiency (light)' }] }

test('Fallout p. 75 legacy links never certify fit or bypass Deathclaw armor restrictions', () => {
  expect(equipmentLoadout(mutant).activeArmor).toBeNull()
  expect(equipmentLoadout(deathclaw).activeArmor).toBeNull()
  expect(equipmentLoadout(deathclaw).armor[0].blocked).toContain('light armor')
  expect(equipmentLoadout({ ...mutant, species: 'Human' }).activeArmor.strengthScoreBonus).toBe(4)
})

async function openGear(hero) {
  saveCharacter(localStorage, hero)
  expect(loadCharacter(localStorage).species).toBe(hero.species)
  const sheet = render(<CharacterSheet />)
  await act(async () => [...sheet.querySelectorAll('.tabs button')].find(b => b.textContent === 'Gear').click())
  return sheet
}

test('resized and purpose-built powered armor remain distinct after reloading a character', async () => {
  const sheet = await openGear(mutant)
  const row = sheet.querySelector('#gear-row-suit').parentElement
  click(row.querySelector('summary'))
  const equip = () => row.querySelector('[aria-label="Equip Power Armor"]')
  const active = () => equipmentLoadout(loadCharacter(localStorage)).activeArmor
  expect(equip().disabled).toBe(true)
  changeValue(row.querySelector('select'), 'resized')
  expect(active()).toBeNull()
  click(equip())
  expect(active()).toMatchObject({ strengthScoreBonus: 0, dr: 7, fitting: { stripped: true } })
  expect(row.textContent).toContain('environmental protection')
  changeValue(row.querySelector('select'), 'purpose-built')
  expect(active()).toMatchObject({ strengthScoreBonus: 4, fitting: { stripped: false } })
  changeValue(row.querySelector('select'), '')
  expect(active()).toBeNull()
})

test('Deathclaw approval is specific to one light suit and can be withdrawn', async () => {
  const inventory = ['first', 'second'].map(id => ({ id, name: 'Leather Armor MkII', quantity: 1 }))
  const sheet = await openGear({ ...deathclaw, inventory })
  const row = sheet.querySelector('#gear-row-first').parentElement
  click(row.querySelector('summary'))
  changeValue(row.querySelector('select'), 'resized')
  const equip = () => row.querySelector('[aria-label="Equip Leather Armor MkII"]')
  expect(equip().disabled).toBe(true)
  const approval = row.querySelector('input[type=checkbox]')
  click(approval)
  click(equip())
  const saved = loadCharacter(localStorage)
  expect(equipmentLoadout(saved).activeArmor.armorPenalty).toBe(-2)
  expect(equipmentLoadout({ ...saved, feats: [] }).activeArmor.armorPenalty).toBe(-4)
  expect(equipmentLoadout(saved).armor[1].blocked).toBeTruthy()
  click(approval)
  expect(equipmentLoadout(loadCharacter(localStorage)).activeArmor).toBeNull()
})

test('a fitted custom suit retains its fit on ordinary edits, not when replaced', () => {
  const armorFit = { species: 'Deathclaw', type: 'resized', category: 'light', approved: true }
  const customEquipment = { name: 'Hide', kind: 'armor', stockUnit: 'armor', category: 'light',
    equipmentBonus: 2, nonproficientBonus: 1, armorPenalty: -1, dr: 1 }
  const [item] = restoreInventory([{ id: 'custom', quantity: 1, customEquipment, armorFit }], [])
  expect(prepareInventoryRow({ quantity: 1 }, item).row.armorFit).toEqual(armorFit)
  expect(prepareInventoryRow({ customEquipment: { ...customEquipment, name: 'New' } }, item).row.armorFit).toBeUndefined()
  const replacement = { ...customEquipment, id: 'homebrew.armor.replacement', equipmentBonus: 4 }
  const linked = linkEquipment(item, replacement)
  expect(linked.armorFit).toBeUndefined()
  const equipped = { armorId: linked.id, weaponIds: [] }
  expect(equipmentLoadout({ ...deathclaw, inventory: [linked], equipped }, [replacement]).activeArmor).toBeNull()
})
