// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'


test('Field review · subsistence, weather sharing and hazard thresholds', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'trail' })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  const panel = root.querySelector('.field-survival')
  click(panel.closest('.skill-row').querySelector('summary'))
  click(panel.querySelector('summary'))
  const use = value => changeValue(panel.querySelector('select'), value)
  const check = (n, text) => {
    changeValue(panel.querySelector('input[type=number]'), String(n))
    expect(panel.querySelector('[role=status]').textContent).toContain(text)
  }
  check(9, 'No food')
  check(11, 'including you · 1')
  check(12, 'including you · 2')
  use('Weather')
  check(14, 'No weather')
  check(17, 'Fortitude +2 · Additional people protected · 2')
  click(panel.querySelector('input[type=checkbox]'))
  check(15, 'Fortitude +4 · Additional people protected · 0')
  use('Hazards')
  check(17, 'Resolve')
  check(18, 'Avoid')
})

test('Field review · covering tracks and clearing foliage exclude one another', () => {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'path', created: true })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  const panel = root.querySelector('.trail-check')
  for (const selector of ['.skill-row', '.field-survival', '.trail-check']) click(panel.closest(selector).querySelector('summary'))
  const toggle = key => click(panel.querySelector('[name=' + key + ']'))
  const result = () => panel.querySelector('[role=status]').textContent
  toggle('passed')
  expect(result()).toContain('Add 5')
  toggle('vehicle')
  expect(result()).toContain('Unavailable')
  toggle('vehicle')
  expect(result()).toContain('half overland')
  changeValue(panel.querySelector('select'), 'Clear foliage')
  expect(result()).toContain('slashing')
  toggle('blade')
  for (const [name, dc] of [['Thorns and briars', 25], ['Bushes and small trees', 20], ['Dense weeds', 15], ['Tall grass', 12]]) {
    changeValue(panel.querySelectorAll('select')[1], name)
    const input = panel.querySelector('[type=number]')
    changeValue(input, String(dc - 1))
    expect(result()).toContain('half speed')
    changeValue(input, String(dc))
    expect(result()).toContain('double move')
  }
})
