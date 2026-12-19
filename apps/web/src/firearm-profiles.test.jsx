// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { STARTING_GEAR_ITEMS } from '../../../packages/compendium/starting-equipment.js'
import { listCampaignEquipment } from '../../../packages/compendium/campaign-equipment.js'
import { namedOptions } from '../../../packages/rules/attack-options.js'
import { equipmentLoadout, withWeaponStats } from './equipment.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { Combat } from './views/combat.jsx'
import { QuickAttacks } from './views/quick-attacks.jsx'

const pump = STARTING_GEAR_ITEMS['mossberg-pump']
const actor = { ...sampleCharacter, attacks: [], feats: [{ name: 'Double Tap' }],
  inventory: [{ id: 'issued', name: pump.name, quantity: 1 }], equipped: { weaponIds: ['issued'] } }

test('issued and catalog firearms resolve the same group, size, rate and range', () => {
  const catalog = listCampaignEquipment()
  const guns = Object.values(STARTING_GEAR_ITEMS).filter(w => w.attackType === 'Ranged')
  expect(guns).toHaveLength(19)
  for (const gun of guns) {
    const record = catalog.find(item => gun.catalogId ? item.id === gun.catalogId : item.name === gun.name)
    const { weaponGroup, size, rateOfFire, rangeIncrementFeet } = gun
    expect(rangeIncrementFeet).toBeGreaterThan(0)
    expect(size && rateOfFire && weaponGroup).toBeTruthy()
    expect(record).toMatchObject({ weaponGroup, size, rateOfFire, rangeIncrementFeet })
  }
})

test('old linked and standalone attacks gain missing stats without changing saved values', () => {
  const legacy = { name: pump.name, inventoryId: 'issued', id: 'saved', damage: '1d8', rateOfFire: 'Single' }
  const { weapons } = equipmentLoadout({ ...actor, attacks: [legacy] })
  expect(weapons[0].profile).toEqual(withWeaponStats(legacy))
  expect(weapons[0].profile).toMatchObject({ ...legacy, size: 'Large', rangeIncrementFeet: 30, weaponGroup: 'shotgun' })
  expect(legacy).not.toHaveProperty('size')
})

test('Core pp. 96–98 and FALLOUT-14 apply to longarms only, including shotguns', () => {
  const options = (id, choices) => namedOptions(actor, null, STARTING_GEAR_ITEMS[id], 'Ranged', '2d8', choices)
  expect(options('pipe-automatic-rifle', { distance: 5 }).attack).toEqual([['Adjacent longarm attack', -4]])
  expect(options('browning-high-power', { distance: 5 }).attack).toEqual([])
  expect(options('mossberg-pump', {}).attack).toEqual([])
  expect(options('sawed-off-shotgun', { distance: 19 }).damage).toEqual([['Shotgun range', -1]])
  expect(options('pipe-rifle', { distance: 60 }).damage).toEqual([])
  expect(options('mossberg-pump', { distance: 300 }).beyond).toBe(false)
})

test('FALLOUT-43 reduces only extra handgun and longarm increments, including shotguns', () => {
  const hero = { ...actor, feats: [{ name: 'Sharpshooter' }] }
  const attack = (gun, steps) => namedOptions(hero, null, gun, 'Ranged', gun.damage,
    { distance: steps * gun.rangeIncrementFeet }).attack
  for (const gun of [STARTING_GEAR_ITEMS['colt-6520'], STARTING_GEAR_ITEMS['pipe-automatic-rifle'], pump]) {
    expect(attack(gun, 5)).toEqual([['Range penalty', -10]])
    expect(attack(gun, 7)).toEqual([['Range penalty', -14], ['Sharpshooter', 2]])
  }
  for (const weaponGroup of ['heavy', undefined]) {
    const gun = { name: 'Heavy machine gun', weaponGroup, rateOfFire: 'A', ammunition: '.50', rangeIncrementFeet: 100 }
    expect(attack(gun, 7)).toEqual([['Range penalty', -14]])
  }
})

function AttackSetup({ character, onRoll }) {
  const [combatChoices, onCombatChange] = React.useState({})
  const props = { character, onRoll, combatChoices, onCombatChange }
  return <>
    <Combat {...props} />
    <QuickAttacks {...props} />
  </>
}

test('Quick Attacks restores Sharpshooter eligibility for a legacy longarm without guessing from ammo', () => {
  const attacks = [{ id: 'saved', name: pump.name, damage: '2d8' },
    { id: 'other', name: 'Unclassified', attackType: 'Ranged', rangeIncrementFeet: 30, ammunition: '12-gauge', damage: '2d8' }]
  const onRoll = vi.fn()
  const root = render(<AttackSetup character={{ ...actor, inventory: [], attacks, feats: [{ name: 'Sharpshooter' }] }} onRoll={onRoll} />)
  changeValue([...root.querySelectorAll('label')].find(l => l.textContent.includes('Distance')).querySelector('input'), '210')
  for (const { name } of attacks) click(root.querySelector(`.quick-attacks [aria-label="Roll ${name} attack"]`))
  expect(onRoll.mock.calls[0][0].rows).toContainEqual(['Sharpshooter', 2])
  expect(onRoll.mock.calls[1][0].rows.flat()).not.toContain('Sharpshooter')
})

test('Quick Attacks applies distance, adjacency override, firing modes and maximum range', () => {
  const onRoll = vi.fn()
  const root = render(<AttackSetup character={actor} onRoll={onRoll} />)
  const field = text => [...root.querySelectorAll('label')].find(l => l.textContent.includes(text)).querySelector('input')
  const button = action => root.querySelector('.quick-attacks [aria-label="Roll Mossberg pump shotgun ' + action + '"]')
  expect(root.textContent).toContain('Double Tap')
  changeValue(field('Distance'), '5')
  expect(field('Adjacent target').checked).toBe(true)
  click(field('Adjacent target'))
  click(button('attack'))
  expect(onRoll.mock.calls.at(-1)[0].rows.flat()).not.toContain('Adjacent longarm attack')
  changeValue(field('Distance'), '60')
  click(button('attack'))
  expect(onRoll.mock.calls.at(-1)[0].rows).toContainEqual(['Range penalty', -4])
  click(button('damage'))
  expect(onRoll.mock.calls.at(-1)[0].rows).toContainEqual(['Shotgun range', -2])
  changeValue(field('Distance'), '1000')
  expect(button('attack')).toBeNull()
  expect(root.textContent).toContain('Beyond range')
})
