// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'

function open() {
  const model = 'Gravity snare'
  const item = { id: 'snare', quantity: 1, name: model, prototypeWeapon: { model, designation: 'Echo', approved: true } }
  saveCharacter(localStorage, { ...sampleCharacter, id: 'guide', created: true, species: 'Human', attacks: [],
    armor: [], inventory: [item], equipped: { weaponIds: ['snare'] }, conditions: [], specialAbilities: [] })
  const root = render(<CharacterSheet />)
  const button = label => [...root.querySelectorAll('button')].find(b => b.textContent === label)
  const attack = () => click(root.querySelector('[aria-label="Roll Gravity snare attack"]'))
  return { root, button, attack }
}

test('Gravity snare · verify an unknown hit in Quick Attacks and record one duration in Combat (Future pp. 73–74)', () => {
  const { root, button, attack } = open()
  expect(root.querySelector('[aria-label="Roll Gravity snare damage"]')).toBeNull()
  expect(button('Confirm snare hit')).toBeUndefined()
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.5).mockReturnValue(.99)
  try {
    attack()
    expect(button('Reflex passed')).toBeUndefined()
    expect(button('Spend 1 AP')).toBeDefined()
    click(button('Confirm snare hit'))
    expect(button('Spend 1 AP')).toBeUndefined()
    changeValue(root.querySelector('#section'), 'combat')
    expect(root.querySelector('.gravity-snare').textContent).toContain('Reflex save · DC 13')
    click(button('Reflex failed · Roll duration'))
    const result = root.querySelector('.gravity-snare').textContent
    expect(result).toContain('Entangled and unable to move for 6 rounds')
    expect(result).toContain('Escape Artist DC 40 or Strength DC 30')
    expect(button('Reflex failed · Roll duration')).toBeUndefined()
    expect(button('Spend 1 AP')).toBeUndefined()
    click(button('Correct save result'))
    click(button('Reflex passed'))
    click(button('Correct save result'))
    random.mockReturnValue(0)
    click(button('Reflex failed · Keep rolled duration'))
    expect(root.querySelector('.gravity-snare').textContent).toContain('unable to move for 6 rounds')
    random.mockReturnValue(.99)
    expect(loadCharacter(localStorage).conditions).toEqual([])
    attack()
    expect(root.textContent).not.toContain('unable to move for 6 rounds')
    expect(button('Confirm Gravity snare')).toBeUndefined()
    expect(button('Reflex passed')).toBeDefined()
  } finally { random.mockRestore() }
})

test('Gravity snare · miss skips the save and success cannot be rerolled (Future pp. 73–74)', () => {
  const { root, button, attack } = open()
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(.99)
  try {
    attack()
    expect(root.textContent).toContain('Miss · No snare effect')
    expect(button('Confirm snare hit')).toBeUndefined()
    expect(button('Reflex passed')).toBeUndefined()
    attack()
    click(button('Reflex passed'))
    expect(root.textContent).toContain('Save passed. No snare effect.')
    expect(button('Reflex failed · Roll duration')).toBeUndefined()
    expect(button('Spend 1 AP')).toBeUndefined()
    expect(root.textContent).not.toContain('Gravity snare duration')
  } finally { random.mockRestore() }
})
