// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter, savedCharacters } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { activeAbilities, availableAbilities } from '../../../packages/rules/activations.js'
import { conditionRows } from '../../../packages/rules/conditions.js'

const hero = { ...sampleCharacter, created: true, classes: [], talents: [], feats: [], conditions: [] }
const leader = levels => ({ ...hero, id: 'leader', name: 'Ash', classes: [{ name: 'Raider Ringleader', levels }] })
const order = sheet => availableAbilities(sheet).find(row => row.name === 'Rule Through Fear')
const button = (root, label) => [...root.querySelectorAll('button')].find(b => b.textContent === label)
const sheet = key => render(<CharacterSheet key={key} />)
const load = () => loadCharacter(localStorage)

test('Orders review · Rule Through Fear level boundaries (Fallout pp. 37–38, FALLOUT-31)', () => {
  expect(order(leader(4))).toBeUndefined()
  for (const [level, bonus, rounds] of [[5, 1, 2], [7, 1, 3], [8, 2, 4], [10, 2, 5]]) {
    expect(order(leader(level))).toMatchObject({
      rounds, recipient: 'ally',
      effects: ['attack.roll', 'damage.roll', 'save.all'].map(target => ({ target, value: bonus, bonusType: 'morale' })),
    })
  }
})

test('Orders review · heard allies only, morale overlap and independent clocks after reload', () => {
  const morale = { id: 'old', kind: 'ability', sourceId: 'rally', name: 'Rally', duration: 'round', rounds: 6,
    effects: [{ target: 'attack.roll', op: 'add', value: 1, bonusType: 'morale' }] }
  saveCharacter(localStorage, { ...hero, id: 'kit', name: 'Kit', conditions: [morale] })
  saveCharacter(localStorage, { ...hero, id: 'fox', name: 'Fox' })
  saveCharacter(localStorage, { ...hero, id: 'out', name: 'Out of earshot' })
  saveCharacter(localStorage, { ...leader(8), abilityUses: { 'round:action-point': 1 } })
  const root = sheet(1)
  click(root.querySelector('.situational summary'))
  changeValue(root.querySelector('[aria-label="Situational ability"]'), order(load()).id)
  const form = root.querySelector('.ability-form')
  expect(form.textContent).toContain('Allies who hear you')
  expect(button(root, 'Activate Rule Through Fear').disabled).toBe(true)
  const labels = [...form.querySelectorAll('fieldset label')]
  expect(labels.map(label => label.textContent)).not.toContain('Ash')
  for (const name of ['Kit', 'Fox']) click(labels.find(label => label.textContent === name).querySelector('input'))
  click(button(root, 'Activate Rule Through Fear'))
  expect(load()).toMatchObject({ actionPoints: 4, abilityUses: { 'round:action-point': 1 } })
  expect(activeAbilities(load())).toHaveLength(0)
  const ally = id => savedCharacters(localStorage).find(row => row.id === id)
  expect(activeAbilities(ally('out'))).toHaveLength(0)
  changeValue([...root.querySelectorAll('select')].find(s => s.value === 'leader'), 'kit')
  sheet(2)
  expect(root.querySelector('.situational').textContent).toContain('from Ash')
  for (const target of ['attack.roll', 'damage.roll', 'save.all']) {
    expect(conditionRows(load(), [target]).map(row => row[1])).toEqual([2])
  }
  for (let i = 0; i < 4; i++) click(button(root, 'Next round'))
  expect(conditionRows(load(), ['attack.roll'])).toEqual([['Rally', 1]])
  expect(conditionRows(load(), ['save.all'])).toEqual([])
  expect(activeAbilities(ally('fox'))[0].rounds).toBe(4)
})
