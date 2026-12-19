// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { sampleCharacter } from '../sample.js'
import { CharacterSheet } from './test-sheet.jsx'
import { saveCharacter, loadCharacter, savedCharacters } from '../character-storage.js'
import { click, changeValue, render } from '../test-dom.js'
import { activateAbility, availableAbilities } from '../../../../packages/rules/activations.js'
import { savingThrow } from '../../../../packages/rules/character-totals.js'
import { weatherSave } from '../../../../packages/rules/weather.js'
import { delayDamage, settleDelayedHit } from '../../../../packages/rules/damage.js'

const hero = { ...sampleCharacter, id: 'hazards', created: true }
const open = overrides => {
  saveCharacter(localStorage, { ...hero, ...overrides })
  return render(<CharacterSheet />)
}
const button = (root, name) => [...root.querySelectorAll('button')].find(b => b.textContent === name)

test('490a-H3 Herbal Master checks the patient before spending powder and applies Glowing One healing', () => {
  const actor = { ...hero, classes: [{ name: 'Shaman', levels: 5 }], inventory: [{ name: 'Healing Powder', quantity: 2 }] }
  const id = availableAbilities(actor).find(a => a.name === 'Herbal Master').id
  const patient = { ...hero, id: 'patient', hp: 1, species: 'Ghoul', classes: [{ name: 'Glowing One', levels: 7 }] }
  const roll = vi.fn(() => 8)
  const treat = target => activateAbility(actor, [target], { id, targets: [target.id] }, { roll })
  expect(treat({ ...patient, species: 'Deathclaw', classes: [], specialAbilities: [{ name: 'Rabid' }] }).error).toContain('Rabid')
  expect(roll).not.toHaveBeenCalled()
  const result = treat(patient)
  expect(result.others[0].hp).toBe(7)
  expect(result.updated.inventory[0].quantity).toBe(1)
  expect(treat(result.others[0]).error).toContain('24')
  saveCharacter(localStorage, patient)
  const root = open(actor)
  click(root.querySelector('.situational summary'))
  changeValue(root.querySelector('[aria-label="Situational ability"]'), id)
  click(root.querySelectorAll('[name="ability-recipient"]')[1])
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(button(root, 'Activate Herbal Master'))
    expect(savedCharacters(localStorage).find(c => c.id === patient.id).hp).toBe(7)
    expect(loadCharacter(localStorage).inventory[0].quantity).toBe(1)
  } finally { random.mockRestore() }
})

test.each(['energy', 'electrical'])('Tesla delayed damage preserves %s type after reload', type => {
  const actor = { ...hero, classes: [{ name: 'Daredevil', levels: 7 }] }
  const armor = { name: 'Tesla Armor', dr: 3, electricalBonus: 10 }
  const { updated } = delayDamage(actor, 23, type, armor)
  const delayed = JSON.parse(JSON.stringify(updated.conditions.at(-1).delayedHit))
  const settled = settleDelayedHit({ ...actor, conditions: [] }, delayed).updated
  expect(settled.hp).toBe(5)
  const { against } = settled.conditions.at(-1)
  expect(savingThrow(actor, 'Fortitude', { against, activeArmor: armor }).modifier).toBe(type === 'electrical' ? 14 : 4)
})

test('490a-H4 Tesla Armor distinguishes electrical massive damage from laser damage across reload', () => {
  const root = open({ inventory: [{ id: 'suit', name: 'Tesla Armor', quantity: 1 }], equipped: { armorId: 'suit', weaponIds: [] } })
  changeValue(root.querySelector('#section'), 'combat')
  changeValue(root.querySelector('[name=damageType]'), 'electrical')
  changeValue(root.querySelector('[name=damage]'), '23')
  click(button(root, 'Take damage'))
  expect(loadCharacter(localStorage).hp).toBe(5)
  render(<CharacterSheet key="reload" />)
  changeValue(root.querySelector('#section'), 'combat')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.26)
  try {
    click(button(root, 'Roll Fortitude'))
    expect(root.textContent).toContain('Fortitude 20 vs DC 15 · Success')
    click(button(root, 'Apply Fortitude result'))
    expect(loadCharacter(localStorage).hp).toBe(5)
  } finally { random.mockRestore() }
})

test('490a-M4 Thick Fur Coat protects only in extreme cold until exchanged', () => {
  const actor = { ...hero, mutations: ['Thick Fur Coat'] }
  const check = (sheet, extremeCold) => weatherSave(sheet, { total: 8, movement: 'half', temperature: true, extremeCold }).modifier
  expect(check(actor, true)).toBe(8)
  expect(check(actor, false)).toBe(4)
  expect(check(hero, true)).toBe(4)
  const root = open(actor)
  click([...root.querySelectorAll('label')].find(l => l.textContent.includes('Extreme cold')).querySelector('input'))
  click(button(root, 'Roll Fortitude against weather'))
  expect(root.querySelector('.roll-entry').textContent).toContain('Thick Fur Coat+4')
})

test('490a-M5 Resolve and Fearless stay prepared until a matching fear save', () => {
  const explorer = { ...hero, classes: [{ name: 'Ruins Explorer', levels: 4 }, { name: 'Daredevil', levels: 1 }] }
  const resolve = activateAbility(explorer, [], { id: 'future.rule.explorer-resolve' }, {}).updated
  const actor = activateAbility(resolve, [], { id: 'core.fearless' }, {}).updated
  expect(savingThrow(actor, 'Fortitude', { against: 'poison' }).modifier).toBe(4)
  expect(savingThrow(actor, 'Will').modifier).toBe(1)
  expect(savingThrow(actor, 'Will', { against: 'fear' }).modifier).toBe(5)
  const legacy = actor.conditions.map(c => ({ ...c, effects: c.effects.map(e => ({
    ...e, target: c.name === 'Resolve' ? 'save.all' : 'save.will',
  })) }))
  const root = open({ ...actor, conditions: legacy })
  const roll = label => click(root.querySelector('[aria-label="Roll ' + label + '"]'))
  roll('Will')
  expect(loadCharacter(localStorage).conditions).toHaveLength(2)
  roll('Fortitude versus fear')
  expect(root.querySelector('.roll-entry').textContent).toContain('Resolve+2')
  expect(loadCharacter(localStorage).conditions).toHaveLength(1)
  roll('Will versus fear')
  expect(root.querySelector('.roll-entry').textContent).toContain('Fearless+4')
  expect(loadCharacter(localStorage).conditions).toHaveLength(0)
})

test('490a-V1 Exterior rider Reflex uses speed without changing ordinary saves', () => {
  const root = open({})
  changeValue(root.querySelector('#section'), 'combat')
  changeValue([...root.querySelectorAll('select')].find(s => s.textContent.includes('All-out')), 'Highway')
  changeValue(root.querySelector('#section'), 'overview')
  const rider = root.querySelector('[aria-label="Roll Reflex versus falling from a vehicle"]')
  expect(rider?.textContent).toContain('+1')
  click(rider)
  expect(root.querySelector('.roll-entry').textContent).toContain('Vehicle speed−2')
  click(root.querySelector('[aria-label="Roll Reflex"]'))
  expect(root.querySelector('.roll-entry').textContent).not.toContain('Vehicle speed')
})
