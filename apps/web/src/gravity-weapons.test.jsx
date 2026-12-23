// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { gravityWeapons } from '../../../packages/compendium/gravity-weapons.js'
import { rodDamage } from '../../../packages/rules/concussion.js'
import { namedOptions } from '../../../packages/rules/attack-options.js'
import { prepareInventoryRow } from './character-inventory.js'
import { equipmentLoadout } from './equipment.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'

afterEach(() => vi.restoreAllMocks())
const read = () => loadCharacter(localStorage)
const go = (root, section) => act(async () => changeValue(root.querySelector('#section'), section))

async function acquire(model) {
  const feats = ['Personal Firearms Proficiency', 'Simple Weapons Proficiency', 'Double Tap', 'Skip Shot']
    .map(name => ({ name }))
  saveCharacter(localStorage, { ...sampleCharacter, id: 'hero', created: true, species: 'Human',
    inventory: [], attacks: [], armor: [], feats, conditions: [], specialAbilities: [] })
  const root = render(<CharacterSheet key="add" />)
  await go(root, 'gear')
  const panel = root.querySelector('.gravity-weapons')
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name="' + key + '"]')
  const add = () => click(panel.querySelector('button:not(.inline-roll)'))
  changeValue(field('model'), model)
  click(field('approved'))
  add()
  expect(read().inventory).toHaveLength(0)
  changeValue(field('designation'), 'Echo')
  add()
  expect(read().inventory).toHaveLength(0)
  click(field('approved'))
  add()
  expect(field('approved').checked).toBe(false)
  click(root.querySelector('[aria-label="Equip ' + model + '"]'))
  render(<CharacterSheet key="reload" />)
  expect(read().inventory[0]).toMatchObject({ quantity: 1, prototypeWeapon: { model, designation: 'Echo', approved: true } })
  expect(equipmentLoadout(read()).weapons[0].equipped).toBe(true)
  expect(root.textContent).toContain('PL 7 · Echo')
  return root
}

test('Gravity weapons · profiles match both printed tables and require approval (Future pp. 73–74)', () => {
  expect(gravityWeapons.map(p => [p.name, p.damage, p.critical, p.rangeIncrementFeet, p.size, p.weightLb,
    p.purchaseDC, p.restriction, p.proficiency])).toEqual([
    ['Concussion rifle', '2d10', 20, 20, 'Large', 6, 22, 'Lic (+1)', 'Personal Firearms Proficiency'],
    ['Gravity snare', undefined, null, 30, 'Large', 7, 17, 'Lic (+1)', 'Personal Firearms Proficiency'],
    ['Concussion rod', '2d8', 20, null, 'Medium', 3, 17, null, 'Simple Weapons Proficiency'],
  ])
  for (const approved of [false, undefined]) {
    const { row } = prepareInventoryRow({ name: 'Gravity snare', prototypeWeapon: { model: 'Gravity snare', designation: 'Echo', approved } })
    expect(equipmentLoadout({ inventory: [row] }).weapons).toEqual([])
  }
})

test('Gravity weapons · standard firing only even with feats, no invented ammunition (FUTURE-102)', async () => {
  const root = await acquire('Gravity snare')
  for (const profile of gravityWeapons.filter(p => p.attackType === 'Ranged')) {
    expect(profile.rateOfFire).toBe('S')
    const weapon = { ...profile, gravityModel: profile.model, id: 'test' }
    const options = namedOptions(read(), null, weapon, 'Ranged', profile.damage, { item: 'test', mode: 'Double Tap' })
    expect(options.modes).toEqual([])
    expect(options.shot).toBeUndefined()
    expect(options.extraDice).toBeUndefined()
  }
  expect(root.querySelector('[aria-label="Roll Gravity snare damage"]')).toBeNull()
  expect(read().inventory[0].capacity).toBeUndefined()
})

test('Gravity weapons · rifle damage opens push, save and actual collision distance after reload', async () => {
  const root = await acquire('Concussion rifle')
  vi.spyOn(Math, 'random').mockReturnValue(.99)
  click(root.querySelector('[aria-label="Roll Concussion rifle damage"]'))
  const roll = root.querySelector('.roll-entry')
  click(roll.querySelector('summary'))
  expect(roll.textContent).toContain('Push 20 ft directly away · Fortitude DC 20')
  changeValue(roll.querySelector('[name=distance]'), '5')
  expect(roll.textContent).toContain('No falling damage')
  changeValue(roll.querySelector('[name=distance]'), '10')
  expect(roll.textContent).toContain('1d6')
  changeValue(roll.querySelector('[name=dealt]'), '15')
  changeValue(roll.querySelector('[name=distance]'), '5')
  await go(root, 'combat')
  click([...root.querySelectorAll('button')].find(b => b.textContent === 'Next round'))
  const size = root.querySelector('.roll-size')
  for (let i = 0; i < 3 && size.getAttribute('aria-expanded') === 'true'; i++) click(size)
  expect(root.querySelector('.roll-entry')).toBeNull()
  click(size)
  expect(root.querySelector('.roll-entry [name=dealt]').value).toBe('15')
  expect(root.querySelector('.roll-entry [name=distance]').value).toBe('5')
  await go(root, 'gear')
  click(root.querySelector('[aria-label="Unequip Concussion rifle"]'))
  const carry = root.querySelector('[aria-label="Carry status for Concussion rifle"]')
  changeValue(carry, 'stored')
  expect(read().inventory[0]).toMatchObject({ weight: '6 lb', carryStatus: 'stored', prototypeWeapon: { designation: 'Echo' } })
})

test('Gravity weapons · rod splits nonlethal critical damage from Knockout Blow', async () => {
  const root = await acquire('Concussion rod')
  await go(root, 'combat')
  click(root.querySelector('.special-attacks > summary'))
  const view = root.querySelector('.knockout-blow')
  click(view.querySelector('summary'))
  changeValue(view.querySelector('[name=weapon]'), read().inventory[0].id)
  for (const key of ['helpless', 'eligible', 'ready']) click(view.querySelector('[name=' + key + ']'))
  vi.spyOn(Math, 'random').mockReturnValue(.99)
  click(view.querySelector('button'))
  click(view.querySelector('[role=status] button'))
  expect(root.querySelector('.roll-entry').textContent).toContain('bludgeoning +')
})

test('Gravity weapons · rod splits the final critical total, giving odd damage to bludgeoning', async () => {
  expect(rodDamage(9)).toEqual({ bludgeoning: 5, concussion: 4 })
  expect(rodDamage(8)).toEqual({ bludgeoning: 4, concussion: 4 })
  const root = await acquire('Concussion rod')
  await go(root, 'combat')
  const damage = root.querySelector('[aria-label="Roll Concussion rod damage"]')
  const panel = damage.closest('.roll-actions').querySelector('details.attack-options')
  click(panel.querySelector('summary'))
  const confirm = [...panel.querySelectorAll('label')].find(el => el.textContent.includes('Confirmed critical'))
  click(confirm.querySelector('input'))
  vi.spyOn(Math, 'random').mockReturnValueOnce(.16).mockReturnValue(0)
  click(damage)
  const roll = root.querySelector('.roll-entry')
  expect(roll.textContent).toContain('4d8')
  const total = Number(roll.querySelector('strong').textContent)
  expect(total % 2).toBe(1)
  expect(roll.textContent).toContain(Math.ceil(total / 2) + ' bludgeoning + ' + Math.floor(total / 2) + ' concussion')
})
