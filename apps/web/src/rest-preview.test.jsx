// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { click, render } from './test-dom.js'
import { restPreview } from '../../../packages/rules/rest-preview.js'

const hero = { ...sampleCharacter, created: true, id: 'rest', level: 5, species: 'Super Mutant',
  classes: [{ name: 'Strong', levels: 5 }], hp: 10, conditions: [] }

test('Rest preview · actual fifth level heals five or ten without editing Current HP (CORE-22)', () => {
  saveCharacter(localStorage, hero)
  const before = loadCharacter(localStorage)
  const root = render(<CharacterSheet />)
  const panel = root.querySelector('.rest-preview')
  click(root.querySelector('.overview-rest > summary'))
  click(panel.querySelector('summary'))
  expect(panel.textContent).toContain('8 hours of sleep → 15 HP')
  expect(panel.textContent).toContain('24 hours of complete bed rest → 20 HP')
  expect(panel.textContent).toContain('Recover 2 points of temporary ability damage')
  expect(loadCharacter(localStorage)).toEqual(before)
})

test('Rest preview · capped totals and eligibility before and after stabilization (Core p. 143)', () => {
  expect(restPreview({ ...hero, hp: 22 })).toEqual({ sleep: 24, bed: 24 })
  expect(restPreview({ ...hero, hp: 0 })).toEqual({ sleep: 5, bed: 10 })
  const patient = { ...hero, hp: -6, talents: [{ name: 'Remain Conscious' }] }
  expect(restPreview(patient)).toBeUndefined()
  for (const phase of ['stable', 'awake']) {
    expect(restPreview({ ...patient, injuryRecovery: { phase } })).toBeUndefined()
    expect(restPreview({ ...patient, injuryRecovery: { phase, tended: true } })).toEqual({ sleep: -1, bed: 4 })
  }
  expect(restPreview({ ...patient, injuryRecovery: { phase: 'healing' } })).toEqual({ sleep: -1, bed: 4 })
  expect(restPreview({ ...patient, hp: -10 })).toBeUndefined()
  expect(restPreview({ ...patient, hp: 0, abilityUses: { 'round:disabled-attack': 1 } })).toBeUndefined()
})
