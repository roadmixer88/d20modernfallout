// @vitest-environment jsdom
import { sampleCharacter } from './sample.js'
import { saveCharacter } from './character-storage.js'
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'

function setup() {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.maneuvers')
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name=' + key + ']')
  return {
    panel,
    set: (key, value) => changeValue(field(key), value),
    toggle: key => click(field(key)),
    result: () => panel.querySelector('[role=status]').textContent,
  }
}

test('Maneuvers · bull rush size limits, charge, follow cap and stable defense', () => {
  const { set, toggle, result } = setup()
  set('target', 'Huge')
  expect(result()).toContain('more than one')
  set('target', 'Small')
  set('attack', '14')
  set('defense', '10')
  expect(result()).toContain('Push up to 5 feet')
  toggle('charge')
  toggle('follow')
  set('remaining', '15')
  expect(result()).toContain('Push up to 15 feet')
  set('remaining', '9')
  expect(result()).toContain('Push up to 10 feet')
  toggle('stable')
  set('target', 'Large')
  expect(result()).toContain('Move back 5 feet')
})

test('Maneuvers · overrun approach, avoidance, blocking and trip outcomes', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'trip', mutations: ['Trip Attack'] })
  const { set, result, panel } = setup()
  set('action', 'Overrun')
  set('response', 'Avoid')
  set('distance', '9')
  expect(result()).toContain('at least 10')
  set('distance', '10')
  expect(result()).toContain('Continue moving')
  set('response', 'Block')
  set('attack', '11')
  set('defense', '12')
  expect(result()).toContain('counter-tripped')
  set('attack', '13')
  expect(result()).toContain('Target falls prone. Continue moving')
  set('action', 'Trip')
  expect(panel.textContent).toContain('Trip Attack replaces the touch check')
  expect(result()).toContain('Enter both')
  set('target', 'Large')
  set('attack', '16')
  set('defense', '12')
  expect(result()).toContain('Tie.')
  set('attack', '15')
  expect(result()).toContain('counter-trip')
  set('attack', '17')
  expect(result()).toContain('Target falls prone.')
})

test('Maneuvers · fatigue prevents the charging bonus', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'tired',
    conditions: [{ id: 'fatigue', kind: 'surgical-fatigue', name: 'Fatigued', effects: [] }] })
  const { panel, result } = setup()
  expect(panel.querySelector('[name=charge]')).toBeNull()
  expect(result()).toContain('Attacker +0')
})
