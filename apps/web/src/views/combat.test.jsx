// @vitest-environment jsdom
import React from 'react'
import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { click, render } from '../test-dom.js'
import { restoreInventory } from '../character-inventory.js'
import { sampleCharacter } from '../sample.js'
import { Combat } from './combat.jsx'

test('shows attack contributions, equipment targets and armor proficiency', () => {
  const character = { ...sampleCharacter, inventory: restoreInventory(sampleCharacter.inventory, []) }
  const sheet = render(<Combat character={character} />)
  expect(sheet.querySelector('.stats dt').textContent).toBe('Base Attack Bonus')
  expect(sheet.querySelector('.stats dd').textContent).toBe('+2')
  expect(sheet.querySelector('#equipment-club summary span').textContent).toBe('Club')
  const armor = sheet.querySelector('#equipment-jacket')
  const proficiency = [...armor.querySelectorAll('dt')].find(label => label.textContent === 'Proficient')
  expect(proficiency.nextElementSibling.textContent).toBe('Yes')
  render(<Combat character={{ ...character, equipped: { weaponIds: [], armorId: null } }} />)
  expect(sheet.querySelector('#attacks').nextElementSibling.textContent).toBe('None recorded.')
  expect(sheet.querySelector('#armor').nextElementSibling.textContent).toBe('No armor equipped.')
})

test('rolls starter and catalog weapons with the active ability, proficiency, and damage modifiers', async () => {
  const character = {
    ...sampleCharacter,
    created: true,
    species: 'Human',
    temporary: { STR: 16 },
    specialAbilities: [{ name: 'Heavy Handed' }],
    attacks: [],
    equipped: { weaponIds: ['starting-gear-weapon', 'catalog-weapon'], armorId: null },
    inventory: [
      { id: 'starting-gear-weapon', name: 'Spear', quantity: 1 },
      { id: 'catalog-weapon', catalogId: 'catalog.firearm', name: 'Service pistol', quantity: 1, stockUnit: 'weapon' },
    ],
  }
  const onRoll = vi.fn()
  const loadCatalog = async () => [{
    id: 'catalog.firearm', name: 'Service pistol', stockUnit: 'weapon', damage: '2d6',
    proficiency: 'Personal Firearms Proficiency',
  }]
  let sheet
  await act(async () => { sheet = render(<Combat character={character} onRoll={onRoll} loadCatalog={loadCatalog} />) })
  const roll = label => click(sheet.querySelector(`[aria-label="Roll ${label}"]`))

  expect(sheet.querySelector('.stats summary strong').textContent).toBe('+5')
  roll('Spear attack')
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({
    dice: '1d20', modifier: 1, rows: expect.arrayContaining([['Temporary Strength score', 1], ['Weapon nonproficiency', -4]]),
  }))
  roll('Spear damage')
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({
    dice: '1d8', modifier: 6, minimum: 1,
    rows: expect.arrayContaining([['Two-handed Strength bonus', 1], ['Heavy Handed', 2]]),
  }))
  roll('Service pistol attack')
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ dice: '1d20', modifier: 4 }))
  roll('Service pistol damage')
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ dice: '2d6', modifier: 0, minimum: 1 }))
})

test('applies the equipped powered armor attack and ability penalties and clears them when removed', () => {
  const character = {
    ...sampleCharacter,
    attacks: [],
    armor: [],
    inventory: [{ id: 'powered', name: 'Power Armor', quantity: 1 }],
    equipped: { weaponIds: [], armorId: 'powered' },
  }
  const onRoll = vi.fn()
  const sheet = render(<Combat character={character} onRoll={onRoll} />)
  expect(sheet.querySelector('#equipment-inventory-powered summary span').textContent).toBe('Power Armor')
  click(sheet.querySelector('[aria-label="Roll Ranged attack"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({
    modifier: -2, rows: expect.arrayContaining([['Armor attack penalty (Power Armor)', -4]]),
  }))
  render(<Combat character={{ ...character, equipped: { weaponIds: [], armorId: null } }} onRoll={onRoll} />)
  click(sheet.querySelector('[aria-label="Roll Ranged attack"]'))
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: 4 }))
})
