// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { click, changeValue, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'

function preview() {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'campaign')
  const panel = root.querySelector('.survival-preview')
  click(panel.querySelector('summary'))
  return panel
}

test('Survival review · initial and recurring fire checks, retry and water', () => {
  const hp = loadCharacter(localStorage).hp
  const panel = preview()
  const press = label => click([...panel.querySelectorAll('button')].find(b => b.textContent === label))
  press('Reflex succeeded')
  expect(panel.textContent).toContain('Ignition prevented')
  for (let round = 0; round < 2; round++) {
    press('Reflex failed')
    expect(panel.textContent).toContain('Apply 1d6 fire damage')
    expect(panel.textContent).toContain('another save at +4')
  }
  press('Reflex succeeded')
  expect(panel.textContent).toContain('Fire extinguished')
  press('Reflex failed')
  press('Extinguish with water')
  expect(panel.textContent).toContain('immediately')
  expect(loadCharacter(localStorage).hp).toBe(hp)
})

test('Survival review · independent resource clocks and Endurance', () => {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'survivor', created: true, feats: [{ name: 'Endurance' }] })
  const panel = preview()
  expect(panel.textContent).toContain('36 hours without water')
  expect(panel.textContent).toContain('3 days without food')
  const [water, food] = panel.querySelectorAll('input')
  const [, thirst, hunger] = panel.querySelectorAll('[role=status]')
  expect(thirst.textContent).toContain('DC 10 (Endurance +4)')
  changeValue(water, '5')
  changeValue(food, '2')
  expect(thirst.textContent).toContain('DC 15')
  expect(hunger.textContent).toContain('DC 12')
  changeValue(water, '-1')
  expect(thirst.textContent).toContain('nonnegative')
})
