// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { saveCharacter } from '../character-storage.js'
import { sampleCharacter } from '../sample.js'
import { CharacterSheet } from './test-sheet.jsx'

test('onboard speed follows the hero between attacks, quick checks and Skills (Core pp. 83, 157)', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'driver', feats: [{ name: 'Drive-By Attack' }] })
  const root = render(<CharacterSheet />)
  const speed = () => [...root.querySelectorAll('select')].find(select => select.textContent.includes('All-out'))
  const roll = label => click(root.querySelector('[aria-label="Roll ' + label + '"]'))
  const drive = () => root.querySelector('[aria-label="Roll Drive"]').closest('.skill-row').querySelector('summary b').textContent
  for (const [choice, total] of [['Stationary', '+2'], ['Alley', '+2'], ['Street', '+1'], ['Highway', '+0'], ['All-out', '−2']]) {
    changeValue(root.querySelector('#section'), 'combat')
    changeValue(speed(), choice)
    changeValue(root.querySelector('#section'), 'overview')
    changeValue(root.querySelector('#preview-query'), 'Drive')
    expect(drive()).toBe(total)
  }
  roll('Drive')
  expect(root.querySelector('.roll-entry').textContent).toContain('Vehicle speed−4')
  roll('Club attack')
  expect(root.querySelector('.roll-entry').textContent).toContain('Drive-By Attack')
  changeValue(root.querySelector('#section'), 'skills')
  const activities = root.querySelector('.skill-activities')
  const shortcut = root.querySelector('button[aria-controls="skill-activities"]')
  expect(activities.open).toBe(false)
  expect(shortcut.textContent).toContain('All-out (-4)')
  click(shortcut)
  expect(speed().value).toBe('All-out')
  expect(drive()).toBe('−2')
  changeValue(speed(), 'Highway')
  click(activities.querySelector('.skill-return'))
  expect(shortcut.textContent).toContain('Highway (-2)')
  roll('Spot')
  expect(root.querySelector('.roll-entry').textContent).toContain('Vehicle speed−2')
  click(shortcut)
  changeValue(speed(), '')
  expect(shortcut.querySelector('strong')).toBeNull()
  expect(drive()).toBe('+2')
})
