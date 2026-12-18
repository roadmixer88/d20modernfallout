// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { click, changeValue, render } from './test-dom.js'

function patient(hp) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'aid', hp, conditions: [] })
  const root = render(<CharacterSheet key={hp} />)
  const panel = root.querySelector('.field-treatment')
  if (panel) click(panel.querySelector('summary'))
  return { root, panel }
}

test('Field treatment · stabilize then revive using separate actions without restoring HP', () => {
  const { root, panel } = patient(-3)
  const record = name => click([...root.querySelectorAll('button')].find(b => b.textContent.startsWith(name)))
  expect(panel.textContent).toContain('Stabilize first')
  expect(panel.querySelector('select')).toBeNull()
  record('Record stabilization')
  expect(panel.textContent).toContain('separate attack action')
  record('Record revival')
  expect(panel.textContent).not.toContain('Record revival')
  expect(loadCharacter(localStorage)).toMatchObject({ hp: -3, injuryRecovery: { phase: 'awake' } })
  expect(patient(-10).panel).toBeNull()
})

test('Field treatment · Restore HP caps at maximum and long-term care replaces normal recovery', () => {
  const { panel } = patient(21)
  expect(panel.textContent).toContain('one success per patient per day')
  changeValue(panel.querySelector('select'), '4')
  expect(panel.textContent).toContain('New total 24 HP')
  expect(loadCharacter(localStorage).hp).toBe(21)
  const next = patient(10).panel
  changeValue(next.querySelector('select'), 'care')
  expect(next.textContent).toContain('New total 19 HP')
  expect(next.textContent).toContain('Alternatively recover 3 points')
  expect(loadCharacter(localStorage).hp).toBe(10)
})
