// @vitest-environment jsdom
import React from 'react'
import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { click, render } from '../test-dom.js'
import { restoreInventory } from '../character-inventory.js'
import { sampleCharacter } from '../sample.js'
import { equipmentLoadout } from '../equipment.js'
import { Combat } from './combat.jsx'
import { QuickAttacks } from './quick-attacks.jsx'
import { combatConditionTargets } from './attack-profiles.jsx'

test('custom conditions apply general, type and individual modifiers to the matching rolls only', () => {
  const options = combatConditionTargets(sampleCharacter)
  const targetFor = label => options.find(option => option.label === label).target
  const effects = [
    ['stat.base-attack', 1], [targetFor('Melee attacks'), -2], [targetFor('Club attack'), -1],
    [targetFor('Club damage'), 2], [targetFor('Melee damage'), -1], [targetFor('Ranged damage'), 3],
  ].map(([target, value]) => ({ op: 'add', target, value }))
  const character = { ...sampleCharacter, conditions: [{ name: 'Crosswind', kind: 'custom', effects }] }
  const onRoll = vi.fn()
  const sheet = render(<QuickAttacks character={character} onRoll={onRoll} />)
  const roll = label => click(sheet.querySelector(`[aria-label="Roll ${label}"]`))
  expect(sheet.querySelector('[aria-label="Roll Club attack"]').textContent).toBe('Attack +2')
  expect(sheet.querySelector('[aria-label="Roll Club damage"]').textContent).toBe('Damage 1d6+3')
  roll('Club attack')
  roll('Club damage')
  render(<Combat character={character} onRoll={onRoll} />)
  expect(sheet.querySelector('#equipment-club summary').textContent).toContain('+2 attack · Damage 1d6+3')
  const weapon = sheet.querySelector('#equipment-club')
  for (const selector of ['.stats', '.special-attacks', '.combat-reference']) {
    expect(weapon.compareDocumentPosition(sheet.querySelector(selector)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  }
  expect(sheet.querySelector('.combat-reference').open).toBe(false)
  expect([...sheet.querySelectorAll('.attack-choice-group legend')].map(el => el.textContent))
    .toEqual(['Target', 'Position', 'Attack style'])
  roll('Club attack')
  roll('Club damage')
  roll('Melee attack')
  roll('Ranged attack')
  expect(onRoll.mock.calls.map(([check]) => check.modifier)).toEqual([2, 3, 2, 3, 3, 5])
  expect(onRoll.mock.calls[0][0].rows.slice(-3)).toEqual([['Crosswind', 1], ['Crosswind', -2], ['Crosswind', -1]])
  const unequipped = { ...character, equipped: { weaponIds: [], armorId: null } }
  expect(combatConditionTargets(unequipped)).toEqual(options)
  render(<QuickAttacks character={unequipped} onRoll={onRoll} />)
  roll('Melee attack')
  expect(onRoll).toHaveBeenLastCalledWith(expect.objectContaining({ modifier: 3 }))
})

test('Quick Rolls previews live formulas and sends the same rolls as Combat', () => {
  const character = { ...sampleCharacter, temporary: { STR: 16 } }
  const onRoll = vi.fn()
  const sheet = render(<QuickAttacks character={character} onRoll={onRoll} />)
  const button = action => sheet.querySelector(`[aria-label="Roll Club ${action}"]`)
  expect(button('attack').textContent).toBe('Attack +5')
  expect(button('damage').textContent).toBe('Damage 1d6+3')
  click(button('attack'))
  click(button('damage'))
  render(<Combat character={character} onRoll={onRoll} />)
  click(button('attack'))
  click(button('damage'))
  const specs = onRoll.mock.calls.map(([{ onNatural, ...roll }]) => ({ ...roll, callback: typeof onNatural }))
  expect(specs.slice(0, 2)).toEqual(specs.slice(2))
})

test('Quick Rolls expands and collapses natural attacks in place', () => {
  const character = { ...sampleCharacter, species: 'Deathclaw', attacks: [], inventory: [] }
  const sheet = render(<QuickAttacks character={character} onRoll={vi.fn()} />)
  const toggle = sheet.querySelector('[aria-expanded]')
  expect(sheet.querySelector('.quick-attacks > .quick-combat-options:last-child')).toBeTruthy()
  expect(sheet.querySelectorAll('.quick-attacks > .quick-attack')).toHaveLength(2)
  click(toggle)
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  expect(sheet.querySelector('[aria-label="Roll Slam damage"]')).toBeTruthy()
  click(toggle)
  expect(sheet.querySelectorAll('.quick-attacks > .quick-attack')).toHaveLength(2)
})

test('Quick Rolls offers generic attacks and Gear when unequipped, with separate catalog feedback', () => {
  const character = { ...sampleCharacter, equipped: { weaponIds: [], armorId: null } }
  const onRoll = vi.fn()
  const onNavigate = vi.fn()
  const sheet = render(<QuickAttacks {...{ character, onRoll, onNavigate }} />)
  click(sheet.querySelector('[aria-label="Roll Ranged attack"]'))
  expect(onRoll).toHaveBeenCalledWith(expect.objectContaining({ label: 'Ranged attack', modifier: 4 }))
  click([...sheet.querySelectorAll('button')].find(node => node.textContent === 'Equip in Gear'))
  expect(onNavigate).toHaveBeenCalledWith('gear')
  click(sheet.querySelector('.quick-combat-link'))
  expect(onNavigate).toHaveBeenCalledWith('combat', 'attack-setup')
  onNavigate.mockClear()
  render(<Combat {...{ character, onRoll, onNavigate }} />)
  click([...sheet.querySelectorAll('button')].find(button => button.textContent === 'Equip in Gear'))
  expect(onNavigate).toHaveBeenCalledWith('gear')
  const linked = { ...character, inventory: [{ id: 'item', catalogId: 'homebrew.test' }], equipped: { weaponIds: ['item'] } }
  const retry = vi.fn()
  const show = status => render(<QuickAttacks character={linked} onRoll={onRoll} onNavigate={onNavigate}
    equipment={{ ...equipmentLoadout(linked), catalog: { status, retry } }} />)
  show('loading')
  expect(sheet.querySelector('[role="status"]').textContent).toContain('Loading')
  expect(sheet.textContent).not.toContain('Equip in Gear')
  show('error')
  click(sheet.querySelector('p button'))
  expect(retry).toHaveBeenCalledOnce()
})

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
  expect(sheet.querySelector('#attacks').nextElementSibling.textContent.trim()).toBe('No attacks equipped.')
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

test('custom d20 modifiers apply once to d20 damage without affecting other dice', () => {
  const character = { ...sampleCharacter, attacks: [...sampleCharacter.attacks,
    { id: 'special', name: 'Special', attackType: 'Melee', damage: '1d20' }],
    conditions: [{ name: 'Fog', kind: 'custom', effects: [
      { op: 'add', target: 'roll.d20', value: -2 }, { op: 'add', target: 'roll.all', value: 1 },
    ] }] }
  const sheet = render(<QuickAttacks character={character} onRoll={vi.fn()} />)
  expect(sheet.querySelector('[aria-label="Roll Special damage"]').textContent).toBe('Damage 1d20−1')
  expect(sheet.querySelector('[aria-label="Roll Club damage"]').textContent).toBe('Damage 1d6+3')
})
