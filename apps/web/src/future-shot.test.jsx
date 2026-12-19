// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { plasmaDamage, plasmaTarget } from '../../../packages/rules/future-shot.js'
import { namedOptions } from '../../../packages/rules/attack-options.js'
import { fireWeapon } from '../../../packages/rules/firearms.js'
import { lotName } from '../../../packages/rules/future-ammo.js'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'

const pistol = { name: 'Sidearm', kind: 'firearm', stockUnit: 'weapon', damage: '2d6', critical: '19–20',
  size: 'Small', damageType: 'Ballistic', ammunition: '9mm', rateOfFire: 'S, A', magazineCapacity: 20,
  weightLb: 1, rangeIncrementFeet: 30, proficiency: 'Personal Firearms Proficiency', weaponGroup: 'handgun' }
const read = () => loadCharacter(localStorage).inventory[0]
const label = (root, text) => [...root.querySelectorAll('label')].find(el => el.textContent.startsWith(text))
const go = (root, section) => act(async () => changeValue(root.querySelector('#section'), section))
afterEach(() => vi.restoreAllMocks())

function open(type, loaded = 1) {
  const lot = { type, caliber: '9mm', designation: 'Echo' }
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'hero', species: 'Human',
    feats: [{ name: pistol.proficiency }, { name: 'Double Tap' }], specialAbilities: [], attacks: [], armor: [],
    equipped: { weaponIds: ['gun'] }, inventory: [
      { id: 'gun', quantity: 1, customEquipment: pistol, loaded, futureLoad: { ...lot, sourceId: 'lot', weight: 0.01 } },
      { id: 'lot', name: lotName(lot), quantity: 20 - loaded, stockType: 'ammunition', futureLot: lot, weight: '0.01 lb' },
    ] })
  const root = render(<CharacterSheet key={type} />)
  const roll = action => click(root.querySelector('[aria-label="Roll Sidearm ' + action + '"]'))
  return { root, roll, latest: () => root.querySelector('.roll-entry').textContent }
}

test('Future shot · Deflecting grants temporary Skip Shot and preserves the last shot damage die', async () => {
  const { root, roll, latest } = open('Deflecting')
  const mode = label(root, 'Attack mode').querySelector('select')
  changeValue(mode, 'Skip Shot')
  expect(root.textContent).toContain('within 10 ft')
  vi.spyOn(Math, 'random').mockReturnValue(.5)
  roll('attack')
  expect(latest()).toContain('Skip Shot')
  expect(read().futureLoad).toBeUndefined()
  expect(loadCharacter(localStorage).feats.some(row => row.name === 'Skip Shot')).toBe(false)
  await go(root, 'combat')
  roll('damage')
  expect(latest()).toContain('1d6')
  expect(root.querySelector('option[value="Skip Shot"]')).toBeNull()
})

test('Future shot · Skip Shot requires two dice and never stacks with an existing feat', () => {
  for (const feats of [[], [{ name: 'Skip Shot' }]]) {
    const actor = { ...sampleCharacter, feats }
    const profile = { ...pistol, id: 'p', inventoryId: 'gun', futureLoad: { type: 'Deflecting' } }
    const mode = dice => namedOptions(actor, null, profile, 'Ranged', dice, { item: 'p', mode: 'Skip Shot' })
    expect(mode('1d8').modes).not.toContain('Skip Shot')
    expect(mode('2d8').modes.filter(value => value === 'Skip Shot')).toHaveLength(1)
    expect(mode('2d8').attack).toContainEqual(['Skip Shot', -2])
    expect(mode('2d8').dice).toBe('1d8')
  }
})

test('Future shot · Seeker adds one on a ranged roll and consumes a Double Tap even on a miss', async () => {
  const { root, roll, latest } = open('Seeker', 3)
  await go(root, 'combat')
  vi.spyOn(Math, 'random').mockReturnValue(0)
  const select = label(root, 'Attack mode').querySelector('select')
  changeValue(select, 'Double Tap')
  roll('attack')
  expect(latest()).toContain('Seeker ammunition')
  expect(read().loaded).toBe(1)
  const hero = loadCharacter(localStorage)
  const profile = { ...pistol, id: 'p', inventoryId: 'gun', futureLoad: read().futureLoad }
  const opts = (weapon, type) => namedOptions({ ...hero, feats: [{ name: 'Double Tap' }] },
    null, weapon, type, '2d6', { item: 'p', mode: 'Double Tap' })
  const aimed = opts(profile, 'Ranged')
  expect(aimed.attack).toContainEqual(['Seeker ammunition', 1])
  expect(aimed.shot.rounds).toBe(2)
  expect(fireWeapon(hero, aimed.shot)).toBeNull()
  expect(opts(profile, 'Melee').attack).not.toContainEqual(['Seeker ammunition', 1])
  expect(opts({ ...profile, futureLoad: undefined }, 'Ranged').attack).not.toContainEqual(['Seeker ammunition', 1])
  changeValue(select, '')
  roll('attack')
  expect(read().loaded).toBe(0)
  expect(read().futureLoad).toBeUndefined()
})

test('Future shot · suppression updates remaining weight immediately and spends the last five rounds', async () => {
  const { root } = open('Seeker', 5)
  await go(root, 'combat')
  changeValue(label(root, 'Attack mode').querySelector('select'), 'Semiautomatic suppression')
  changeValue(label(root, 'Distance (ft)').querySelector('input'), '20')
  click([...root.querySelectorAll('button')].find(el => el.textContent.includes('Suppress ·')))
  expect(read().loaded).toBe(0)
  expect(read().futureLoad).toBeUndefined()
  await go(root, 'gear')
  expect(root.querySelector('.gear-weight').textContent).toContain('1.15 lb')
})

test('Future shot · plasma reduces only existing armor and assigns odd points to ballistic', () => {
  expect([0, 1, 2, 3, 6].map(armor => plasmaTarget(18, armor))).toEqual([
    { defense: 18, armor: 0 }, { defense: 18, armor: 1 }, { defense: 17, armor: 1 },
    { defense: 16, armor: 1 }, { defense: 16, armor: 4 },
  ])
  expect(plasmaTarget(18, '')).toBeUndefined()
  expect(plasmaTarget('', 4)).toBeUndefined()
  expect(plasmaDamage(9)).toEqual({ ballistic: 5, fire: 4 })
  expect(plasmaDamage(1)).toEqual({ ballistic: 1, fire: 0 })
})

test('Future shot · plasma keeps adjusted Defense through confirmation and splits the final critical total', async () => {
  const { root, roll, latest } = open('Plasma-coated')
  await go(root, 'combat')
  changeValue(label(root, 'Target Defense').querySelector('input'), '25')
  changeValue(label(root, 'Armor included').querySelector('input'), '4')
  expect(root.textContent).toContain('Plasma-coated Defense 23 · armor +2')
  vi.spyOn(Math, 'random').mockReturnValueOnce(.91).mockReturnValueOnce(.91).mockReturnValueOnce(.2).mockReturnValue(0)
  roll('attack')
  expect(root.textContent).toContain('Last shot · Plasma-coated · Hit')
  click([...root.querySelectorAll('button')].find(el => el.textContent === 'Confirm Sidearm'))
  expect(root.textContent).toContain('Confirmed · critical on hit')
  roll('damage')
  expect(latest()).toContain('4d6')
  expect(latest()).toContain('3 ballistic + 2 fire')
  expect(read().loaded).toBe(0)
  roll('damage')
  expect(latest()).not.toContain('ballistic +')
})
