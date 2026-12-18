// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'

test('Size review · independent creature attack and Defense previews preserve recorded totals', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'large', species: 'Super Mutant' })
  const before = loadCharacter(localStorage)
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.size-review')
  click(panel.querySelector('summary'))
  const [attacker, defender] = panel.querySelectorAll('select')
  const [attack, defense] = panel.querySelectorAll('input')
  const [first, second] = panel.querySelectorAll('[role=status]')
  expect(attacker.value).toBe('Large')
  expect(first.textContent).not.toContain('Total')
  changeValue(attack, '5')
  changeValue(defense, '12')
  for (const [size, modifier] of Object.entries({
    Colossal: -8, Gargantuan: -4, Huge: -2, Large: -1, 'Medium-size': 0, Small: 1, Tiny: 2, Diminutive: 4, Fine: 8,
  })) {
    changeValue(attacker, size)
    expect(first.textContent).toContain('Total ' + (5 + modifier))
    expect(second.textContent).toContain('Total 12')
    changeValue(defender, size)
    expect(second.textContent).toContain('Total ' + (12 + modifier))
    changeValue(defender, 'Medium-size')
  }
  changeValue(attack, '1.5')
  expect(first.textContent).toContain('Enter a whole number')
  expect(loadCharacter(localStorage)).toEqual(before)
})
