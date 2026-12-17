// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { reconcileInjury } from '../../../packages/rules/injury-recovery.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { click, render } from './test-dom.js'

afterEach(() => vi.restoreAllMocks())

function patient(hp, created = true) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'patient', hp, created })
  const sheet = render(<CharacterSheet />)
  const panel = sheet.querySelector('[aria-label="Injury and recovery"]')
  const press = name => click([...panel.querySelectorAll('button')].find(b => b.textContent.startsWith(name)))
  const random = vi.spyOn(Math, 'random')
  function check(name, success) {
    random.mockReturnValue(success ? 0.99 : 0)
    press(name)
    expect(panel.textContent).toContain(success ? 'Success' : 'Failure')
    press('Apply recovery result')
    expect(panel.textContent).not.toContain('Apply recovery result')
  }
  return { panel, press, check }
}

// Core PDF pp. 132, 142–143, CORE-60.
test('unaided recovery separates round, hourly and daily Fortitude checks', () => {
  const { check, panel } = patient(-3)
  check('Stabilization', true)
  check('Hourly', false)
  expect(loadCharacter(localStorage)).toMatchObject({ hp: -3, injuryRecovery: { phase: 'stable', tended: false } })
  check('Hourly', true)
  check('Daily', false)
  expect(loadCharacter(localStorage)).toMatchObject({ hp: -4, injuryRecovery: { phase: 'awake' } })
  check('Daily', true)
  expect(panel.textContent).toContain('Natural healing is available')
  expect(panel.querySelector('button')).toBeNull()
  const saved = loadCharacter(localStorage)
  expect(saved.injuryRecovery.phase).toBe('healing')
  for (const hp of [1, -5]) expect(reconcileInjury(saved, { ...saved, hp }).injuryRecovery).toBeUndefined()
})

test('the sample can receive aid and heal while unconscious, then wake without a daily save', () => {
  const { check, panel, press } = patient(-2, false)
  press('Record stabilization')
  check('Hourly', false)
  expect(panel.textContent).toContain('Natural healing is available')
  expect(loadCharacter(localStorage)).toMatchObject({ hp: -2, injuryRecovery: { phase: 'stable', tended: true } })
  press('Record revival')
  expect(panel.textContent).not.toContain('Daily natural healing')
  click(panel.querySelector('input'))
  expect(panel.textContent).toContain('Daily natural healing')
})

test('failed stabilization at −9 HP ends the recovery workflow', () => {
  const { check, panel } = patient(-9)
  check('Stabilization', false)
  expect(loadCharacter(localStorage).hp).toBe(-10)
  expect(panel.textContent).toContain('Dead')
  expect(panel.querySelector('button')).toBeNull()
})
