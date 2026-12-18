// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'

function incoming(talents = []) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'observer', created: true,
    feats: [{ name: 'Dodge' }], talents, conditions: [] })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.defense-context').closest('details')
  click(panel.querySelector('summary'))
  const [type, position] = panel.querySelectorAll('select')
  const result = () => panel.querySelector('[role=status]').textContent
  const toggle = name => click([...panel.querySelectorAll('label')].find(label =>
    label.textContent.startsWith(name)).querySelector('input'))
  return { type, position, result, toggle, initial: Number(result().split(' ')[1]) }
}

test('Modifier review · unseen attacks deny Dexterity and dodge but only invisibility grants +2 (Core 133, 145)', () => {
  const { type, position, result, toggle, initial } = incoming()
  toggle('My designated Dodge')
  expect(result()).toBe('Defense ' + (initial + 1))
  toggle('Hidden attacker')
  expect(result()).toBe('Defense ' + (initial - 2))
  toggle('Invisible attacker')
  expect(result()).toBe('Defense ' + (initial - 2) + ' · Enemy attack +2')
  toggle('Hidden attacker')
  changeValue(type, 'ranged')
  expect(result()).toBe('Defense ' + (initial - 2) + ' · Enemy attack +2')
  toggle('Invisible attacker')
  toggle('Flat-footed')
  expect(result()).toBe('Defense ' + (initial - 2))
  toggle('Flat-footed')
  for (const attack of ['melee', 'ranged']) {
    changeValue(type, attack)
    for (const posture of ['Stunned or cowering', 'Climbing', 'Grappling someone else', 'Pinned', 'Helpless']) {
      changeValue(position, posture)
      const values = { 'Stunned or cowering': initial - 4, Climbing: initial - 4,
        'Grappling someone else': initial - 2, Pinned: initial - (attack === 'melee' ? 11 : 7), Helpless: 5 }
      expect(result()).toBe('Defense ' + values[posture])
    }
  }
})

test('Modifier review · Uncanny Dodge retains Defense against unseen attacks until immobilized (Core 24, 145)', () => {
  const { result, toggle, position, initial } = incoming([{ name: 'Uncanny Dodge 1' }])
  toggle('Invisible attacker')
  expect(result()).toBe('Defense ' + initial + ' · Enemy attack +2')
  changeValue(position, 'Immobilized')
  expect(result()).toBe('Defense ' + (initial - 2) + ' · Enemy attack +2')
})
