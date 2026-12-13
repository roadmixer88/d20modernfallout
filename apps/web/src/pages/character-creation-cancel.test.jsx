// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { saveCharacter } from '../character-storage.js'
import { sampleCharacter } from '../sample.js'
import { steps } from '../character-creation.js'
import { CharacterSheet } from './character-sheet.jsx'

// Prefill legal choices so every step is reachable with ordinary Continue clicks.
vi.mock('../character-creation.js', async importOriginal => {
  const actual = await importOriginal()
  return { ...actual, initialDraft: {
    ...actual.initialDraft, age: '25', background: 'Wastelander', method: 'rolled',
    rolled: { STR: 12, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 12 },
    className: 'Strong', talent: 'Extreme Effort', occupation: 'Religious',
    occupationSkills: ['Knowledge (art)', 'Listen', 'Sense Motive'],
    featOne: 'Alertness', featTwo: 'Improved Initiative',
    ranks: { 'core.skill.climb': 4, 'core.skill.jump': 4, 'core.skill.listen': 4, 'core.skill.sense-motive': 4 },
  } }
})

test('canceling untouched creation leaves the sample character active without a save', () => {
  const page = render(<CharacterSheet storage={localStorage} />)
  click(page.querySelector('#create-character'))
  click([...page.querySelectorAll('button')].find(button => button.textContent === 'Cancel creation'))
  expect(page.querySelector('#section').value).toBe('overview')
  expect(page.querySelector('h1').textContent).toBe(sampleCharacter.name)
  expect(localStorage.length).toBe(0)
})

test.each(steps)('Cancel creation from %s restores Overview without writing the roster', step => {
  for (const name of ['Kai', 'Alex']) {
    saveCharacter(localStorage, { ...sampleCharacter, inventory: [], created: true, id: name, name })
  }
  const before = JSON.stringify(localStorage)
  const page = render(<CharacterSheet storage={localStorage} />)
  const button = name => [...page.querySelectorAll('button')].find(item => item.textContent === name)
  click(button('Combat'))
  click(button('Create character'))
  const name = () => page.querySelector('#creation-identity input')
  changeValue(name(), 'Unsaved draft')
  for (let index = 0; index < steps.indexOf(step); index++) click(button('Continue'))
  expect(page.querySelector('h2').textContent).toBe(step)
  if (step === steps[0]) {
    changeValue(name(), ' ')
    click(button('Continue'))
    expect(page.querySelector('[role="alert"]').textContent).toContain('Enter a character name')
  }
  click(button('Cancel creation'))
  expect(page.querySelector('#section').value).toBe('overview')
  expect(document.activeElement.textContent).toBe('Overview')
  expect(page.querySelector('h1').textContent).toBe('Alex')
  expect(page.querySelector('.creation-entry select').value).toBe('Alex')
  expect(JSON.stringify(localStorage)).toBe(before)
  click(button('Create character'))
  expect(name().value).toBe('')
})
