// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { activateAbility } from '../../../packages/rules/activations.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { saveCharacter } from './character-storage.js'
import { click, render, changeValue } from './test-dom.js'

const jinxed = { ...sampleCharacter, created: true, id: 'actor', specialAbilities: [{ name: 'Jinxed' }] }
const patient = { ...sampleCharacter, id: 'ally', hp: 2 }

test.each([1, 2, 3])('Jinxed Surgery retains the natural %i even above DC (Fallout p. 15, Core pp. 75–76)', die => {
  const actor = { ...jinxed, inventory: [{ name: 'Surgery kit' }], feats: [{ name: 'Surgery' }] }
  const result = activateAbility(actor, [patient], { id: 'core.surgery', targets: ['ally'] }, {
    resolveCheck: () => ({ modifier: 19, targets: ['skill.check'] }),
    roll: spec => spec.dice === '1d20' ? 19 + die : 2,
  })
  if (die < 3) {
    expect(result.others[0]).toEqual(patient)
    expect(result.message).toContain('Surgery failed after 2 h')
  } else expect(result.others[0].hp).toBe(4)
})

test('FALLOUT-05 marks a failed confirmation and skill roll but leaves Fortitude unchanged', () => {
  saveCharacter(localStorage, jinxed)
  const sheet = render(<CharacterSheet />)
  const roll = name => click(sheet.querySelector('[aria-label="Roll ' + name + '"]'))
  const latest = () => sheet.querySelector('.roll-label').textContent
  const random = vi.spyOn(Math, 'random').mockReturnValue(.06)
  try {
    random.mockReturnValueOnce(.99)
    roll('Club attack')
    click([...sheet.querySelectorAll('button')].find(b => b.textContent === 'Confirm Club'))
    expect(sheet.textContent).toContain('Not confirmed')
    expect(latest()).toContain('Jinxed · automatic failure')
    click([...sheet.querySelectorAll('button')].find(b => b.textContent === 'Roll Survival for weather'))
    expect(latest()).toContain('Jinxed · automatic failure')
    roll('Fortitude')
    expect(latest()).toBe('Fortitude')
  } finally { random.mockRestore() }
})

test('Cheat Fate replaces the initial attack with a Jinxed miss (Future p. 31, Fallout p. 15)', () => {
  saveCharacter(localStorage, { ...jinxed, classes: [{ name: 'Swindler', levels: 1 }] })
  const sheet = render(<CharacterSheet />)
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.99).mockReturnValue(.06)
  const button = label => [...sheet.querySelectorAll('button')].find(b => b.textContent === label)
  try {
    click(sheet.querySelector('[aria-label="Roll Club attack"]'))
    expect(button('Confirm Club')).toBeTruthy()
    click(button('Cheat Fate'))
    expect(button('Confirm Club')).toBeUndefined()
    expect(sheet.querySelector('.roll-label').textContent).toContain('Jinxed')
  } finally { random.mockRestore() }
})

test('nearby Jinxed exposure affects hits only while selected and preserves history (Fallout p. 15)', () => {
  saveCharacter(localStorage, { ...jinxed, specialAbilities: [] })
  const sheet = render(<CharacterSheet />)
  const near = sheet.querySelector('.situational input[type=checkbox]')
  const strike = sheet.querySelector('.unarmed-strike')
  changeValue(strike.querySelector('input[type=number]'), '1')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.06)
  try {
    click(near)
    click(strike.querySelector('[aria-label="Roll Unarmed attack"]'))
    expect(strike.textContent).toContain('Miss')
    click(near)
    click(strike.querySelector('[aria-label="Roll Unarmed attack"]'))
    expect(strike.textContent).toContain('Hit')
    expect(sheet.querySelectorAll('.roll-label')[1].textContent).toContain('Jinxed')
  } finally { random.mockRestore() }
})
