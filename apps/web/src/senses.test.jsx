// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { click, render, changeValue } from './test-dom.js'

function setup() {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.senses')
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name=' + key + ']')
  return { set: (key, value) => changeValue(field(key), value), toggle: key => click(field(key)),
    result: () => [...panel.querySelectorAll('[role=status]')].map(el => el.textContent).join(' '), panel }
}

test('Senses review · darkness, light and independent concealment (Core 146–147, 214)', () => {
  const { set, result, panel } = setup()
  expect(panel.textContent).toContain('Battery life is 6 hours')
  set('light', 'Near-total darkness')
  expect(result()).toContain('40%')
  set('sense', 'Low-light vision')
  expect(result()).toContain('20%')
  set('light', 'Shadows (moderate darkness)')
  expect(result()).toContain('0%')
  set('light', 'Total darkness')
  set('sense', 'Darkvision')
  set('distance', '61')
  set('range', '60')
  expect(result()).toContain('50%')
  set('distance', '60')
  expect(result()).toContain('0%')
  set('other', '50')
  expect(result()).toContain('Guess the location')
  set('sense', 'Blindsight')
  expect(result()).not.toContain('Blindsight in range')
  set('range', '60')
  expect(result()).toContain('Blindsight in range')
})

test('Senses review · presence, pinpointing and robot sensors (Future 186, FUTURE-84)', () => {
  const { set, result, panel, toggle } = setup()
  set('light', 'Total darkness')
  set('sense', 'Scent')
  set('distance', '31')
  expect(result()).not.toContain('Presence detected')
  set('wind', 'Upwind')
  expect(result()).toContain('Presence detected')
  expect(result()).toContain('Guess the location')
  toggle('located')
  expect(result()).not.toContain('Guess the location')
  set('wind', 'Downwind')
  expect(result()).toContain('Guess the location')
  set('distance', '5')
  expect(result()).toContain('Pinpointed by scent. Miss chance 50%')
  for (const sense of ['Class IX', 'Nerve Web']) {
    set('sense', sense)
    expect(result()).toContain('Pinpointed by scent. Miss chance 0%')
    expect(panel.textContent).toContain(sense === 'Class IX' ? '+2 on sensor skills' : 'Taste and +4')
  }
  set('distance', '181')
  expect(result()).toContain('50%')
})

test('Senses review · equipment operating noise and highest Hide bonus (FUTURE-39/40)', () => {
  const { set, result, toggle } = setup()
  set('listen', '8')
  set('armor', 'Light')
  expect(result()).toContain('Listen DC 8 · Hide +4')
  toggle('quiet')
  set('armor', 'Medium')
  expect(result()).toContain('Listen DC 18 · Hide +6')
  toggle('sealed')
  toggle('quiet')
  expect(result()).toContain('Listen DC 8 · Hide +10')
  set('armor', 'None')
  expect(result()).toContain('Hide +0')
})

test('Senses review · Table 7-9 durations and the CORE-31 flashlight beam', () => {
  const { set, result } = setup()
  for (const [name, feet, hours] of [['Torch', 20, 2], ['Candle', 5, 12], ['Halogen lantern', 40, 24], ['Flashlight', 30, 6]]) {
    set('source', name)
    set('minutes', String(hours * 60 - 1))
    expect(result()).toContain(feet + ' ft')
    expect(result()).toContain('1 minute remaining')
    set('minutes', String(hours * 60))
    expect(result()).toContain('Light exhausted')
  }
})
