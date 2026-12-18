// @vitest-environment jsdom
import React from 'react'
import { test, expect } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { carriedWeight, prepareInventoryRow } from './character-inventory.js'
import { carrying, loadSpeed, loadThresholds } from '../../../packages/rules/carrying.js'
import { click, changeValue, render } from './test-dom.js'
import { applyDamage, damageReduction } from '../../../packages/rules/damage.js'
import { inventoryProfiles } from '../../../packages/compendium/inventory-profiles.js'
import { takeDose } from '../../../packages/rules/chem-effects.js'
import { activateAbility, availableAbilities } from '../../../packages/rules/activations.js'

function loadHero(weight, extra = {}) {
  const inventory = [...sampleCharacter.inventory, { id: 'scrap', name: 'Scrap', weight: weight - 9 + ' lb', quantity: 1 }]
  const hero = { ...sampleCharacter, created: true, id: 'hauler', species: 'Human',
    inventory, carriedWeight: carriedWeight(inventory), ...extra }
  saveCharacter(localStorage, hero)
  return render(<CharacterSheet loadCatalog={async () => []} />)
}

test.each([
  [58, '+4', '+2', 15, 30], [58.1, '+1', '−1', 15, 20], [116, '+1', '−1', 15, 20],
  [117, '−2', '−4', 14, 15], [175, '−2', '−4', 14, 15],
])('490a-H6 Strength 14 at %i lb adjusts attacks, skills, Defense and speed', (lb, attack, jump, defense, speed) => {
  const root = loadHero(lb)
  const roll = name => root.querySelector('[aria-label="Roll ' + name + '"]')
  changeValue(root.querySelector('#preview-query'), 'Jump')
  expect(roll('Club attack').textContent).toContain(attack)
  expect(roll('Jump').closest('.skill-row').querySelector('summary b').textContent).toBe(jump)
  const stat = name => [...root.querySelectorAll('.overview-row-summary')].find(row =>
    row.textContent.includes(name)).querySelector('strong').textContent
  expect(stat('Defense')).toBe(String(defense))
  expect(stat('Speed')).toBe(speed + ' ft')
  if (lb > 58) {
    click(roll('Club attack'))
    expect(root.querySelector('.roll-entry').textContent).toContain('Encumbrance')
  }
})

test('490a-H6 storing a stack removes its weight and survives reload', () => {
  const root = loadHero(117)
  changeValue(root.querySelector('#section'), 'gear')
  changeValue(root.querySelector('[aria-label="Carry status for Scrap"]'), 'stored')
  expect(loadCharacter(localStorage).carriedWeight[1]).toBe('9 lb')
  expect(loadCharacter(localStorage).inventory.find(i => i.id === 'scrap').carryStatus).toBe('stored')
  changeValue(root.querySelector('#section'), 'overview')
  expect(root.querySelector('[aria-label="Roll Club attack"]').textContent).toContain('+4')
})

test('490a-H6 worn clothing loses the exemption when renamed as armor', () => {
  const jacket = prepareInventoryRow({ name: 'Uniform', weight: '4 lb', carryStatus: 'worn' }).row
  expect(carriedWeight([jacket])[1]).toBe('0 lb')
  const armor = prepareInventoryRow({ name: 'Tesla Armor', weight: '35 lb' }, jacket).row
  expect(carriedWeight([armor])[1]).toBe('35 lb')
})

test('490a-H6 known weight is a minimum, with the best equipment bonus and fractional size limits', () => {
  const hero = { ...sampleCharacter, species: 'Super Mutant', specialAbilities: [{ name: 'Small Frame' }],
    feats: [{ name: 'Strong Back' }], inventory: [
      { name: 'Backpack', carryStatus: 'in-use', weight: '3 lb' },
      { name: 'Mesh vest', carryStatus: 'in-use', weight: '1 lb' },
      { name: 'Salvage', weight: '134 lb' }, { name: 'Unknown' },
    ] }
  expect(carrying(hero)).toMatchObject({ strength: 17, thresholds: [137.6,276.8,416], unknown: 1, level: 1 })
  expect(loadThresholds(35, 'huge')[2]).toBe(12800)
  expect(loadSpeed(35, 1)).toBe(20)
  expect(loadSpeed(35, 2)).toBe(15)
  expect(loadSpeed(40, 1)).toBe(30)
})

test('490a-H6 faster heroes keep the lower armor speed limit', () => {
  const root = loadHero(70, {
    play: sampleCharacter.play.map(row => row[0] === 'Speed' ? ['Speed', '40 ft'] : row),
    inventory: [{ id: 'metal', name: 'Metal Armor', quantity: 1, weight: '70 lb' }],
    equipped: { armorId: 'metal' },
  })
  expect(root.textContent.includes('Speed20 ft')).toBe(true)
})

test.each([[176,5],[350,5],[351,0]])('490a-H6 overload at %i lb blocks attacks and caps movement', (weight, speed) => {
  const root = loadHero(weight)
  expect(root.textContent).toContain('Over capacity')
  expect(root.querySelector('[aria-label="Roll Club attack"]').disabled).toBe(true)
  expect(root.textContent).toContain('Speed' + speed + ' ft')
  expect(root.textContent).toContain('Defense13')
})

test('490a-D1 ordinary reduction takes the highest, Smart Survival and eligible Hide of Scars add once', () => {
  const scientist = { ...sampleCharacter, level: 7, classes: [{ name: 'Field Scientist', levels: 7 }], hp: 18, actionPoints: 3 }
  const psycho = inventoryProfiles().find(item => item.name === 'Psycho')
  const dosed = { ...scientist, ...takeDose(scientist, psycho, () => 99) }
  const reaction = availableAbilities(dosed, []).find(action => action.name === 'Smart Survival')
  const protectedHero = activateAbility(dosed, [], { id: reaction.id }, {}).updated
  expect(protectedHero.actionPoints).toBe(2)
  const hit = applyDamage(protectedHero, null, 12, true)
  expect(hit.hp).toBe(16)
  expect(damageReduction({ ...protectedHero, ...hit }, null, true)).toBe(5)

  // A legacy activation and the permanent perk represent the same benefit.
  const character = { hp: 20, feats: [{ name: 'Hide of Scars' }], conditions: [
    { name: 'Psycho', effects: [{ op: 'add', target: 'damageReduction', value: 5, scope: { damageType: 'all' } }] },
    ...['Hide of Scars', 'Smart Survival'].map(name => ({ kind: 'ability', duration: 'damage', name,
      sourceId: name === 'Hide of Scars' ? 'fallout.perk.hide-of-scars' : 'core.smart-survival',
      effects: [{ op: 'add', target: 'stat.damage-reduction', value: 5 }] })),
  ] }
  expect(damageReduction(character, { dr: 3 }, true)).toBe(15)
  expect(damageReduction(character, { dr: 7 }, 'fire')).toBe(12)
  const burned = applyDamage(character, { dr: 7 }, 14, 'fire')
  expect(burned.hp).toBe(18)
  expect(burned.conditions.map(row => row.name)).toEqual(['Psycho'])
  expect(applyDamage({ ...character, ...burned }, null, 11, true).hp).toBe(17)
})
