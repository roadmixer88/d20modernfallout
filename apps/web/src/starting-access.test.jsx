// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { buildCharacter, creationContext, initialDraft, startingChoiceProblems } from './character-creation.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { render } from './test-dom.js'
import { resolveStartingEquipment } from '../../../packages/rules/starting-equipment.js'

// 2277 packages, Fallout PDF pp. 9–14. Isolate gear from unrelated feat and rank choices.
const rifle = 'medium-bolt-action-hunting-rifle'
const draft = (packageName, options) => {
  const human = !['Ghoul', 'Super Mutant', 'Deathclaw'].includes(packageName)
  return { ...initialDraft, name: 'Courier', species: human ? 'Human' : packageName,
    background: human ? packageName : '', className: 'Strong', talent: 'Extreme Effort', method: 'rolled',
    rolled: { STR: 12, DEX: 12, CON: 12, INT: 14, WIS: 12, CHA: 12 }, mutantIntelligence: '18', wealthRoll: '5',
    startingGear: { packageName, ...options } }
}

test.each([
  ['Paramilitary', { sidearm: 'browning-high-power', longarm: rifle }, 9, 'Leather Armor'],
  ['Wastelander', { weapon: rifle, water: 'water-flask' }, 6, 'Utility knife'],
  ['Vault Dweller', { weapon: rifle }, 9, 'Pip-Boy'],
  ['Reaver', { weapon: rifle }, 9, 'Stimpak'],
  ['Beastlord', { weapon: rifle, water: 'milk-skin' }, 6, 'Scavenged food for one week'],
  ['Tribal', { weapon: rifle, water: 'milk-skin' }, 6, 'Scavenged food for one week'],
  ['Ghoul', { weapon: rifle }, 6, 'Worn clothes'],
  ['Super Mutant', { weapon: 'bolt-action-hunting-rifle' }, 3, 'Stimpak'],
  ['Deathclaw', { carry: 'sling' }, 0, 'Carrying sling'],
])('Starting access · %s grants free supplies and preserves separate reloads', (origin, selections, spares, supply) => {
  const slot = selections.longarm ? 'longarm' : 'weapon'
  const input = draft(origin, { selections, loaded: { [slot]: 2 }, hasPl6Source: false,
    hasLocalFirearms: true, rolls: { localFirearm: 40, longarmCategory: 70 } })
  const ctx = creationContext(input)
  expect(ctx.startingGear.problems).toEqual([])
  const hero = buildCharacter(input, ctx)
  expect(hero.saves.find(([name]) => name === 'Wealth')).toEqual(
    buildCharacter(input, { ...ctx, startingGear: null }).saves.find(([name]) => name === 'Wealth'))
  expect(saveCharacter(localStorage, hero)).toBe('Saved.')
  const items = loadCharacter(localStorage).inventory
  expect(items.some(item => item.name === supply)).toBe(true)
  if (!spares) return expect(items.every(item => !item.capacity && !item.stockType)).toBe(true)
  const weapon = 'starting-gear-' + slot
  expect(items.find(item => item.id === weapon)).toMatchObject({ capacity: 3, loaded: 2 })
  expect(items.find(item => item.id === weapon + '-reserve').quantity).toBe(spares)
  if (selections.sidearm) expect(items.find(item => item.id === 'starting-gear-sidearm-reserve').quantity)
    .toBe(3 * items.find(item => item.id === 'starting-gear-sidearm').capacity)
})

test('Starting access · Reaver requires established PL 6 stock before rolling and restores issued energy cells in Gear', async () => {
  const input = draft('Reaver', { selections: { weapon: 'wattz-2000' }, rolls: { energyWeapon: 45, energyCategory: 76 } })
  for (const hasPl6Source of [undefined, false]) {
    const denied = { ...input, startingGear: { ...input.startingGear, hasPl6Source } }
    const context = creationContext(denied)
    expect(context.startingGear.requiredRolls).toEqual([])
    expect(startingChoiceProblems(denied, context).details).toMatch(/stock/)
  }
  input.startingGear.hasPl6Source = true
  const ctx = creationContext(input)
  expect(ctx.startingGear.problems).toEqual([])
  expect(saveCharacter(localStorage, buildCharacter(input, ctx))).toBe('Saved.')
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  await act(async () => [...sheet.querySelectorAll('.tabs button')].find(b => b.textContent === 'Gear').click())
  expect(sheet.textContent).toContain('Wattz 2000')
  expect(sheet.textContent).toContain('MFC reserve cells')
  expect(loadCharacter(localStorage).inventory.find(item => item.stockType === 'MFC').quantity).toBe(2)
  const stock = { species: 'Human', background: 'Reaver', hasPl6Source: true }
  expect(resolveStartingEquipment({ ...stock, rolls: { energyWeapon: 45, energyCategory: 75 } }).groups[0].options.map(i => i.id)).toEqual(['wattz-1000'])
  const conventional = resolveStartingEquipment({ ...stock, rolls: { energyWeapon: 46 } })
  expect(conventional.groups[0].options.every(i => i.progressLevel <= 5)).toBe(true)
})
