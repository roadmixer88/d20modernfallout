// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { render, changeValue, click } from './test-dom.js'
import { specialRollOptions } from '../../../packages/rules/special-rolls.js'

afterEach(() => vi.restoreAllMocks())
const actor = { ...sampleCharacter, created: true, id: 'spender', hp: 23, actionPoints: 4, feats: [],
  talents: [{ name: 'Second Wind' }], classes: [{ name: 'Tough', levels: 3 }],
  abilities: sampleCharacter.abilities.map(a => a.key === 'CON' ? { ...a, score: 16 } : a) }
const sheet = key => render(<CharacterSheet key={key} />)
const saved = () => loadCharacter(localStorage)
const button = (root, text) => [...root.querySelectorAll('button')].find(b => b.textContent === text)
const roll = root => click(root.querySelector('[aria-label="Roll Dexterity"]'))
const spend = root => button(root, 'Spend 1 AP')
function wind(root) {
  click(root.querySelector('.situational summary'))
  changeValue(root.querySelector('[aria-label="Situational ability"]'), 'core.second-wind')
  return button(root, 'Activate Second Wind')
}

test('Action spending · Second Wind shares the round limit and never adds a roll boost (CORE-04)', () => {
  saveCharacter(localStorage, actor)
  const root = sheet('first')
  roll(root)
  const before = root.querySelector('.roll-result strong').textContent
  click(wind(root))
  expect(saved()).toMatchObject({ hp: 24, actionPoints: 3, abilityUses: { 'round:action-point': 1 } })
  expect(root.querySelector('.roll-result strong').textContent).toBe(before)
  expect(spend(root).disabled).toBe(true)
  const next = sheet('reload')
  expect(spend(next)).toBeUndefined()
  roll(next)
  expect(spend(next).disabled).toBe(true)
  click(button(next, 'Next round'))
  expect(spend(next)).toBeUndefined()
  roll(next)
  click(spend(next))
  expect(saved().actionPoints).toBe(2)
})

test('Action spending · Daredevil 4 allows a feature and a boosted check in one round (Core pp. 37, 174)', () => {
  saveCharacter(localStorage, { ...actor, level: 8, classes: [{ name: 'Tough', levels: 4 }, { name: 'Daredevil', levels: 4 }] })
  const root = sheet('boost')
  roll(root)
  const original = Number(root.querySelector('.roll-result strong').textContent)
  vi.spyOn(Math, 'random').mockReturnValueOnce(.6).mockReturnValue(0)
  click(spend(root))
  expect(Number(root.querySelector('.roll-result strong').textContent)).toBe(original + 4)
  click(wind(root))
  expect(saved()).toMatchObject({ hp: 24, actionPoints: 2, abilityUses: { 'round:action-point': 2 } })
  expect(spend(root).disabled).toBe(true)
})

test('Action spending · only unresolved rolled checks qualify before the outcome is known (Core p. 37)', () => {
  const eligible = (target, changes = {}) => specialRollOptions(actor, [], {
    roll: { count: 1, sides: 20 }, targets: [target], ...changes,
  }).some(option => option.id === 'action-point')
  for (const target of ['attack.roll', 'save.all', 'skill.check', 'ability.check', 'level.check']) {
    expect(eligible(target)).toBe(true)
    expect(eligible(target, { resolved: true })).toBe(false)
  }
  for (const take of [10, 20]) expect(eligible('skill.check', { take })).toBe(false)
  expect(eligible('damage.roll')).toBe(false)
})
