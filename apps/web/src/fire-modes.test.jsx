// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { render, click, changeValue } from './test-dom.js'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { prepareInventoryRow } from './character-inventory.js'
import { weaponProfile } from './views/attack-profiles.jsx'
import { firePlan } from '../../../packages/rules/firearms.js'

const saved = () => loadCharacter(localStorage)
const rounds = () => saved().inventory[0].loaded
const button = (root, name) => [...root.querySelectorAll('button')].find(b => b.textContent.includes(name))
const roll = (root, type) => root.querySelector('[aria-label="Roll AK112 ' + type + '"]')
function open(loaded, mode) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'rifle', species: 'Human',
    inventory: [{ id: 'ak', name: 'AK112', quantity: 1, capacity: 24, ...(loaded != null && { loaded }) }],
    equipped: { weaponIds: ['ak'] }, attacks: [], feats: [{ name: 'Burst Fire' }, { name: 'Strafe' }] })
  const root = render(<CharacterSheet />)
  click(button(root.querySelector('.tabs'), 'Combat'))
  if (mode) changeValue([...root.querySelectorAll('select')].find(s => s.textContent.includes('Autofire')), mode)
  return root
}

test('Fire modes spend a burst once on a miss and block another when the magazine is short', () => {
  const root = open(9, 'Burst Fire')
  vi.spyOn(Math, 'random').mockReturnValue(0)
  click(roll(root, 'attack'))
  expect(rounds()).toBe(4)
  expect(roll(root, 'attack')).toBeNull()
  expect(root.textContent).toContain('Reload in Gear')
  click([...root.querySelectorAll('label')].find(l => l.textContent.includes('three-round burst')).querySelector('input'))
  click(roll(root, 'attack'))
  expect(rounds()).toBe(1)
})

test('Fire modes allow critical confirmation and damage after firing the last round', () => {
  const root = open(1)
  vi.spyOn(Math, 'random').mockReturnValue(0.999)
  click(roll(root, 'attack'))
  expect(rounds()).toBe(0)
  click(button(root, 'Confirm AK112'))
  click(roll(root, 'damage'))
  expect(rounds()).toBe(0)
})

test('Fire modes resolve Strafe against Defense 10 and preserve untracked loads', () => {
  const root = open(undefined, 'Strafe')
  expect(root.textContent).toContain('Track ammunition manually')
  expect(root.textContent).toContain('5 × 20 ft')
  vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(0.999)
  click(roll(root, 'attack'))
  expect(roll(root, 'damage')).toBeNull()
  click(roll(root, 'attack'))
  click(roll(root, 'damage'))
  expect(rounds()).toBeUndefined()
  const legacy = saved().inventory[0]
  expect(prepareInventoryRow({ note: 'Loaned' }, legacy).row.loaded).toBeUndefined()
  expect(prepareInventoryRow({ loaded: 0 }, legacy).row.loaded).toBe(0)
})

test('Fire modes limit suppression by distance, charge five rounds and use the full round', () => {
  const root = open(10, 'Semiautomatic suppression')
  expect(button(root, 'Suppress ·').disabled).toBe(true)
  const distance = [...root.querySelectorAll('label')].find(l => l.textContent.includes('Distance (ft)')).querySelector('input')
  changeValue(distance, '140')
  expect(button(root, 'Suppress ·').disabled).toBe(true)
  changeValue(distance, '139')
  expect(button(root, 'Suppress ·').disabled).toBe(false)
  expect(root.textContent).toContain('Will DC 15')
  click(button(root, 'Suppress ·'))
  expect(rounds()).toBe(5)
  expect(saved().abilityUses['round:suppression']).toBe(1)
  expect(roll(root, 'attack')).toBeNull()
  click(button(root, 'Next round'))
  expect(saved().abilityUses['round:suppression']).toBeUndefined()
  expect(roll(root, 'attack')).toBeTruthy()
})

test('Fire modes separate ordinary and advanced firearm proficiency penalties', () => {
  const gun = { id: 'w', name: 'Rifle', proficiency: 'Personal Firearms Proficiency',
    attackType: 'Ranged', rateOfFire: 'S,A', damage: '2d8' }
  const attack = (...names) => weaponProfile({ ...sampleCharacter, created: true,
    combatChoices: { item: 'w', mode: 'Autofire' }, feats: names.map(name => ({ name })) },
    { size: 'medium' }, null, gun).attack
  const personal = 'Personal Firearms Proficiency'
  const advanced = 'Advanced Firearms Proficiency'
  const trained = attack(personal, advanced).modifier
  expect(attack(personal).modifier).toBe(trained - 4)
  expect(attack(advanced).modifier).toBe(trained - 4)
  expect(attack().modifier).toBe(trained - 8)
})

test('Fire modes distinguish OICW, untrained burst, area fire and suppression', () => {
  const plan = mode => firePlan({ id: 'w', name: 'OICW' }, ['S','A'], () => false, { item: 'w', mode }, [])
  expect(plan('Two-round burst').rounds).toBe(2)
  expect(plan('Burst without feat').rounds).toBe(5)
  expect(plan('Autofire')).toMatchObject({ rounds: 10, area: true })
  expect(plan('Autofire').effect).toContain('Reflex DC 15')
  expect(plan('Automatic suppression')).toMatchObject({ rounds: 10, suppress: true })
  expect(plan('Automatic suppression').effect).toContain('Will DC 20')
  expect(plan('Automatic suppression').effect).toContain('Robots and beasts with INT 3 or less are exempt')
})
