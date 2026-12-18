// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'


test('Escape review · approved rope DC, restraints and pin timing from Skills', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'escape',
    skills: [{ name: 'Escape Artist', ranks: 2, total: '+4', abilityMod: '+2' }] })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  changeValue(root.querySelector('#skill-search'), 'Escape Artist')
  const panel = root.querySelector('.escape-check')
  click(panel.closest('.skill-row').querySelector('summary'))
  click(panel.querySelector('summary'))
  changeValue(panel.querySelector('input'), '12')
  expect(panel.textContent).toContain('Escape Artist DC 22')
  for (const [task, text] of [['Net', 'DC 20'], ['Steel handcuffs', 'DC 35'], ['Tight space', 'DC 30'],
    ['Grapple or pin', 'leaves you grappled'], ['Zip-tie handcuffs', 'automatically fails'], ['Ropes', 'Enter the binder']]) {
    changeValue(panel.querySelector('select'), task)
    expect(panel.querySelector('[role=status]').textContent).toContain(text)
  }
})
