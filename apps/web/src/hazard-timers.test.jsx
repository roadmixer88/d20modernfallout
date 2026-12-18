// @vitest-environment jsdom
import React from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true }
  HTMLDialogElement.prototype.close ??= function (returnValue = '') {
    this.open = false
    this.returnValue = returnValue
    this.dispatchEvent(new Event('close'))
  }
})

// Core PDF pp. 75–76, 215–216. The player tracks deadlines and successful
// treatment, then turns off the caregiver's ranks after the relevant save.
test.each([
  ['poison', 'Initial success. Secondary save at 12:01 even after success.', .8, 23],
  ['disease', 'Salmonellosis. Initial effects day 2 at noon. Daily saves from day 3.', .1, 9],
])('Hazard timers · manually recorded %s follow-up survives a round and reload', (hazard, note, random, total) => {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'exposure', created: true,
    feats: [{ name: 'Ultra Immune System' }], abilityUses: { 'round:action-point': 1 } })
  const root = render(<CharacterSheet />)
  const control = label => root.querySelector(`[aria-label="${label}"]`)
  const save = name => control('Roll Fortitude versus ' + name)
  const field = name => root.querySelector(`dialog [name="${name}"]`)
  const roll = vi.spyOn(Math, 'random').mockReturnValue(random)
  try {
    click(save(hazard))
    expect(root.querySelector('.roll-result strong').textContent).toBe(String(total))
  } finally { roll.mockRestore() }

  click(control('Add condition'))
  changeValue(field('name'), 'Treated ' + hazard)
  changeValue(field('description'), note)
  click(field('addModifier'))
  changeValue(field('target'), 'save.' + hazard)
  changeValue(field('amount'), '3')
  click(root.querySelector('dialog [type=submit]'))
  click(root.querySelector('.situational summary'))
  click([...root.querySelectorAll('button')].find(button => button.textContent === 'Next round'))
  render(<CharacterSheet key="reload" />)
  expect(root.textContent).toContain(note)
  expect(save(hazard).textContent).toContain('+9')
  expect(save(hazard === 'poison' ? 'disease' : 'poison').textContent).toContain('+6')
  click(save(hazard))
  expect(root.querySelector('.roll-entry').textContent).toContain('Treated ' + hazard + '+3')
  click(control('Toggle Treated ' + hazard))
  render(<CharacterSheet key="resolved" />)
  expect(save(hazard).textContent).toContain('+6')
})
