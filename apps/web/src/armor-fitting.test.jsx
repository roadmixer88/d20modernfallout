// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { equipmentLoadout } from './equipment.js'
import { savingThrow } from '../../../packages/rules/character-totals.js'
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
  click(row.querySelector('input[type=checkbox]'))
  expect(active().matchingHelmet).toBe(true)
  changeValue(row.querySelector('select'), 'resized')
  expect(active().matchingHelmet).toBe(false)
  expect(row.textContent).not.toContain('Wear matching helmet')
  changeValue(row.querySelector('select'), 'purpose-built')
  expect(active().matchingHelmet).toBe(false)
  changeValue(row.querySelector('select'), '')
  expect(active()).toBeNull()
})

test('Gear warns about a possible manual helmet duplicate and preserves the condition', async () => {
  const manual = { id: 'old-bonus', kind: 'custom', name: 'Power Armor helmet',
    effects: [{ op: 'add', target: 'save.radiation', value: 5 }] }
  const sheet = await openGear({ ...mutant, species: 'Human', conditions: [manual] })
  const row = sheet.querySelector('#gear-row-suit')
  click(row.querySelector('input[type=checkbox]'))
  expect(row.textContent).toContain('Possible duplicate helmet bonus from Power Armor helmet')
  expect(loadCharacter(localStorage).conditions[0]).toMatchObject(manual)
  await act(async () => changeValue(sheet.querySelector('#section'), 'overview'))
  click(sheet.querySelector('[aria-label="Toggle Power Armor helmet"]'))
  expect(sheet.querySelector('[aria-label="Roll Fortitude versus radiation"]').textContent).toContain('+9')
  expect(loadCharacter(localStorage).conditions[0].active).toBe(false)
})

test.each([['Environmental Armor', 60, 10], ['Environmental Armor MkII', 90, 11]])(
  '%s needs its helmet for separate avoidance and Fortitude rolls (Fallout p. 74)', async (name, chance, save) => {
    const sheet = await openGear({ ...mutant, species: 'Human', inventory: [{ ...powered, name }],
      armor: [], equipped: { armorId: 'suit', weaponIds: [] } })
    const tab = name => act(async () => changeValue(sheet.querySelector('#section'), name))
    const toggle = () => click(sheet.querySelector('#gear-row-suit input[type=checkbox]'))
    const button = label => sheet.querySelector('[aria-label="Roll ' + label + '"]')
    toggle()
    const active = equipmentLoadout(loadCharacter(localStorage)).activeArmor
    expect(active.avoidance).toBe(chance)
    await tab('overview')
    for (const target of ['radiation', 'airborne pathogens']) {
      expect(button('Fortitude versus ' + target).textContent).toContain('+' + save)
    }
    expect(button('Fortitude versus poison')).toBeNull()
    click(button('Avoid radiation or airborne pathogens ≤ ' + chance + '%'))
    expect(sheet.querySelector('.roll-entry').textContent).toContain('1d100')
    await tab('gear')
    toggle()
    await tab('overview')
    expect(button('Fortitude versus radiation')).toBeNull()
    expect(sheet.querySelector('[aria-label^="Roll Avoid radiation"]')).toBeNull()
  })

test('Tesla Armor gives +10 only on Fortitude against electrical damage while equipped', async () => {
  const sheet = await openGear({ ...mutant, species: 'Human', inventory: [{ ...powered, name: 'Tesla Armor' }],
    armor: [], equipped: { armorId: 'suit', weaponIds: [] } })
  const tab = name => act(async () => changeValue(sheet.querySelector('#section'), name))
  const electrical = () => sheet.querySelector('[aria-label="Roll Fortitude versus electrical damage"]')
  await tab('overview')
  expect(electrical().textContent).toContain('+14')
  expect(sheet.querySelector('[aria-label="Roll Fortitude versus radiation"]')).toBeNull()
  click(electrical())
  expect(sheet.querySelector('.roll-entry').textContent).toContain('Tesla Armor+10')
  await tab('gear')
  click(sheet.querySelector('[aria-label="Unequip Tesla Armor"]'))
  await tab('overview')
  expect(electrical()).toBeNull()
})

test('matching helmets follow individual suits through Gear and Overview (Fallout pp. 73–75)', async () => {
  const other = { id: 'second', name: 'Advanced Power Armor MkII', quantity: 1 }
  const sheet = await openGear({ ...mutant, species: 'Human', inventory: [powered, other], feats: [] })
  const active = () => equipmentLoadout(loadCharacter(localStorage)).activeArmor
  const tab = async name => act(async () => [...sheet.querySelectorAll('.tabs button')].find(b => b.textContent === name).click())
  const button = label => sheet.querySelector('[aria-label="' + label + '"]')
  const toggle = () => click(sheet.querySelector('#gear-row-suit input[type=checkbox]'))
  expect(active().matchingHelmet).toBe(false)
  toggle()
  expect(active().matchingHelmet).toBe(true)
  await tab('Overview')
  expect(button('Roll Fortitude versus radiation').textContent).toContain('+9')
  expect(button('Roll Fortitude versus airborne pathogens').textContent).toContain('+9')
  click(button('Roll Fortitude versus airborne pathogens'))
  expect(sheet.querySelector('.roll-label').textContent).toContain('Fortitude versus airborne pathogens')
  expect(button('Roll Fortitude versus poison')).toBeNull()
  await tab('Gear')
  click(button('Equip Advanced Power Armor MkII'))
  expect(active().matchingHelmet).toBe(false)
  click(button('Equip Power Armor'))
  expect(active().matchingHelmet).toBe(true)
  toggle()
  expect(active().matchingHelmet).toBe(false)
  await tab('Overview')
  expect(button('Roll Fortitude versus radiation')).toBeNull()
})

test.each([
  [[], 4, 4], [['Glowing One'], 6, 4], [['Fast Metabolism'], 0, 0],
  [['Glowing One', 'Fast Metabolism'], 2, 0],
])('hazard saves isolate traits, helmet and Rad-X (Fallout pp. 15, 52–53, 75) %j', (traits, radiation, poison) => {
  const hero = { ...sampleCharacter, specialAbilities: traits.map(name => ({ name })) }
  const save = (against, activeArmor) => savingThrow(hero, 'Fortitude', { against, activeArmor }).modifier
  expect(save('radiation')).toBe(radiation)
  expect(save('poison')).toBe(poison)
  const helmet = { matchingHelmet: true }
  expect(save(undefined, helmet)).toBe(4)
  expect(save('airborne', helmet)).toBe(9)
  expect(save('poison', helmet)).toBe(poison)
  hero.conditions = [{ name: 'Rad-X', effects: [{ op: 'add', target: 'save.fortitude.bonusFromRadX', value: 2 }] }]
  expect(save('radiation', helmet)).toBe(radiation + 7)
  expect(save('radiation', { ...helmet, fitting: { stripped: true } })).toBe(radiation + 2)
  expect(save('airborne', helmet)).toBe(9)
  expect(save('disease', helmet)).toBe(4)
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
