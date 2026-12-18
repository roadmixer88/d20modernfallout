// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { defenseTotal } from './defense.js'

afterEach(() => vi.restoreAllMocks())
const rounds = () => loadCharacter(localStorage).inventory[0].loaded

async function open(traits, defense, melee = false) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'hero', species: 'Human',
    specialAbilities: traits.map(name => ({ name })), feats: [], attacks: melee ? [{ id: 'tonfa', name: 'Tonfa', attackType: 'Melee', damage: '1d4', damageAbility: 'STR' }] : [], armor: [],
    equipped: { weaponIds: melee ? [] : ['weapon'] }, inventory: melee ? [] : [{ id: 'weapon', name: 'AK112', quantity: 1, capacity: 24, loaded: 2 }] })
  const root = render(<CharacterSheet key="initial" />)
  await act(async () => changeValue(root.querySelector('#section'), 'combat'))
  const target = [...root.querySelectorAll('label')].find(el => el.textContent.startsWith('Target Defense'))
  changeValue(target.querySelector('input'), String(defense))
  const roll = label => root.querySelector('[aria-label="Roll ' + label + '"]')
  const confirm = () => [...root.querySelectorAll('button')].find(b => b.textContent.startsWith('Confirm ' + (melee ? 'Tonfa' : 'AK112')))
  return { root, roll, confirm, latest: () => root.querySelector('.roll-entry').textContent }
}

// Core PDF pp. 129–139, 145–148. Fallout pp. 15–18 (FALLOUT-04/05).
test('Attack resolution · expanded range must hit, natural 20 threatens and natural 1 cannot confirm', async () => {
  const { root, roll, confirm, latest } = await open(['Finesse'], 100)
  const random = vi.spyOn(Math, 'random').mockReturnValue(.91)
  click(roll('AK112 attack'))
  expect(latest()).toContain('Weapon nonproficiency−4')
  expect(confirm()).toBeUndefined()
  expect(rounds()).toBe(1)
  random.mockReturnValue(.99)
  click(roll('AK112 attack'))
  expect(rounds()).toBe(0)
  random.mockReturnValue(0)
  click(confirm())
  expect(root.textContent).toContain('Not confirmed')
  expect(roll('AK112 damage').textContent).not.toContain('Critical')
  click(roll('AK112 damage'))
  render(<CharacterSheet key="again" />)
  await act(async () => changeValue(root.querySelector('#section'), 'combat'))
  expect(rounds()).toBe(0)
  expect(roll('AK112 attack')).toBeNull()
})

test.each([
  [[], 1, 'Not confirmed'],
  [[], 2, 'Confirmed · critical on hit'],
  [['Jinxed'], 2, 'Not confirmed'],
])('Attack resolution · %j natural %i against Defense 1 results in %s', async (traits, die, message) => {
  const { root, roll, confirm } = await open(traits, 1)
  vi.spyOn(Math, 'random').mockReturnValueOnce(.99).mockReturnValue((die - .5) / 20)
  click(roll('AK112 attack'))
  click(confirm())
  expect(root.textContent).toContain(message)
  expect(rounds()).toBe(1)
})

test('Attack resolution · Tonfa meets Defense, Heavy Handed confirms twice and Finesse keeps the low dice', async () => {
  const { roll, confirm } = await open(['Heavy Handed', 'Finesse'], 18, true)
  const random = vi.spyOn(Math, 'random').mockReturnValue(.91)
  click(roll('Tonfa attack'))
  random.mockReturnValue(.66)
  click(confirm())
  expect(roll('Tonfa damage').textContent).not.toContain('Critical')
  click(confirm())
  expect(roll('Tonfa damage').textContent).toContain('Critical')
  random.mockReturnValueOnce(.99).mockReturnValueOnce(.6).mockReturnValueOnce(.26).mockReturnValue(0)
  click(roll('Tonfa damage'))
  // Lowest 1 and 2, plus twice (2 Strength + 2 Heavy Handed).
  expect(document.querySelector('.roll-result strong').textContent).toBe('11')
})

test('Attack resolution · touch and lost Dexterity remove different Defense components', () => {
  const hero = { ...sampleCharacter, feats: [{ name: 'Dodge' }] }
  const stat = hero.play.find(([label]) => label === 'Defense')
  const total = context => defenseTotal(hero, stat, undefined, { dodge: true, ...context })[1]
  expect(total({})).toBe(16)
  expect(total({ touch: true })).toBe(15)
  expect(total({ flatFooted: true })).toBe(13)
  expect(total({ touch: true, flatFooted: true })).toBe(12)
})
