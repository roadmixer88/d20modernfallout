// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { initiativeOrder } from '../../../packages/rules/initiative-order.js'
import { changeTiming } from '../../../packages/rules/initiative-timing.js'

const load = () => loadCharacter(localStorage)
const button = (root, label) => [...root.querySelectorAll('button')].find(b => b.textContent === label)
function combat(key) {
  const root = render(<CharacterSheet key={key} />)
  changeValue(root.querySelector('#section'), 'combat')
  click(root.querySelector('.initiative-order summary'))
  click(root.querySelector('.initiative-timing summary'))
  return root
}
const sample = { ...sampleCharacter, initiativeCount: 15, initiativeModifier: 2 }
function ready(root) {
  const panel = root.querySelector('.initiative-timing')
  changeValue(panel.querySelector('select'), 'Move')
  changeValue(panel.querySelector('input'), 'When gate opens, enter')
  click(button(panel, 'Declare ready'))
}

test('Timing review · delay rejects higher counts and survives reload', () => {
  saveCharacter(localStorage, sample)
  const root = combat(1)
  const field = root.querySelector('.initiative-timing input[type=number]')
  for (const value of ['15', '16', '2.5']) {
    changeValue(field, value)
    click(button(root, 'Delay turn'))
    expect(load().initiativeCount).toBe(15)
  }
  changeValue(field, '-2')
  click(button(root, 'Delay turn'))
  combat(2)
  expect(root.querySelector('.initiative-order li').textContent).toContain('-2')
  expect(load()).toMatchObject({ initiativeCount: -2, initiativeModifier: 2, initiativePlan: { delayed: true } })
  click(button(root, 'End combat'))
  expect(load().initiativePlan).toBeUndefined()
})

test('Timing review · expire unused ready at next action, not at round boundary', () => {
  saveCharacter(localStorage, sample)
  const root = combat(1)
  ready(root)
  click(button(root, 'Next round'))
  combat(2)
  expect(root.querySelector('.initiative-timing').textContent).toContain('When gate opens, enter')
  expect(root.querySelector('.initiative-order [aria-label="Roll Initiative again"]')).toBeNull()
  click(button(root, 'Next action · expire unused ready'))
  expect(load().initiativePlan.ready).toBeUndefined()
  ready(root)
  click(button(root, 'Next round'))
  click(button(root, 'Next round'))
  expect(load().initiativePlan.ready).toBeUndefined()
})

test('Timing review · next-round interruption precedes higher modifier and replaces regular turn', () => {
  saveCharacter(localStorage, { ...sample, created: true, id: 'scout', name: 'Scout', initiativeCount: 18, initiativeModifier: 6 })
  saveCharacter(localStorage, { ...sample, created: true, id: 'guard', name: 'Guard' })
  const root = combat(1)
  ready(root)
  click(button(root, 'Next round'))
  changeValue(root.querySelector('.initiative-timing select'), 'scout')
  click(button(root, 'Interrupt now'))
  combat(2)
  expect(load()).toMatchObject({ initiativeCount: 18, initiativePlan: { before: 'scout', replacesTurn: true } })
  expect(root.querySelector('.initiative-order li').textContent).toBe('Guard · 18 (+2)')
  expect(button(root, 'Delay turn')).toBeUndefined()
  click(button(root, 'Next round'))
  expect(button(root, 'Delay turn')).toBeTruthy()
  expect(load().initiativePlan.before).toBe('scout')
})

test('Timing review · same-round interruption keeps AP and opportunity budgets and Bruiser order', () => {
  const actor = { ...sample, abilityUses: { 'round:action-point': 1, 'round:opportunity': 1 } }
  const { updated } = changeTiming(actor, { type: 'ready', action: 'Attack', trigger: 'Gate' })
  const target = { id: 'target', count: 10, modifier: 2 }
  const result = changeTiming(updated, { type: 'interrupt', target })
  expect(result.updated.abilityUses).toEqual(actor.abilityUses)
  expect(result.updated.initiativePlan.replacesTurn).toBe(false)
  const hero = { id: 'hero', before: 'target', count: 10, modifier: 2, bruiser: true }
  expect(initiativeOrder([hero, target]).turns[0].id).toBe('target')
  expect(initiativeOrder([{ ...target, delayed: true }, { ...target, id: 'other' }]).turns[0].tie).toBe('Compare Dexterity')
})

test('Timing review · malformed ready and failed storage during a next-round interrupt', () => {
  saveCharacter(localStorage, { ...sample, created: true, id: 'scout', name: 'Scout' })
  saveCharacter(localStorage, { ...sample, created: true, id: 'guard', name: 'Guard',
    initiativePlan: { target: {}, ready: { action: 'Move', trigger: {} } } })
  const root = combat(1)
  ready(root)
  click(button(root, 'Next round'))
  changeValue(root.querySelector('.initiative-timing select'), 'scout')
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('full') })
  try {
    click(button(root, 'Interrupt now'))
    expect(root.querySelector('.initiative-timing').textContent).toContain('Browser storage is unavailable')
  } finally {
    write.mockRestore()
  }
})
