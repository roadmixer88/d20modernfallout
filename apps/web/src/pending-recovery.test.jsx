// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { pendingAttack, injuryStatus, reserveAttack } from '../../../packages/rules/injury-recovery.js'
import { advanceAbilities } from '../../../packages/rules/activations.js'

const hero = { ...sampleCharacter, hp: 0, id: 'interrupted', created: true, conditions: [], talents: [] }
const saved = () => loadCharacter(localStorage)
const button = (root, label) => [...root.querySelectorAll('button')].find(b => b.textContent === label)
const finish = 'Finish attack · −1 HP'
function edit(root, hp) {
  const field = root.querySelector('#edit-hp')
  changeValue(field, String(hp))
  click(field.form.querySelector('button[type=submit]'))
}

function interrupt(hp) {
  saveCharacter(localStorage, hero)
  const root = render(<CharacterSheet key="before" />)
  click(root.querySelector('[aria-label="Roll Unarmed attack"]'))
  expect(pendingAttack(saved())).toBe(true)
  edit(root, hp)
  return render(<CharacterSheet key="after" />)
}

test.each([5, -3, -9])('Pending recovery · interrupted at %i HP charges once even across reload (CORE-22)', hp => {
  const root = interrupt(hp)
  expect(pendingAttack(saved())).toBe(true)
  click(button(root, finish))
  expect(saved().hp).toBe(hp - 1)
  expect(pendingAttack(saved())).toBe(false)
  expect(button(root, finish)).toBeUndefined()
  click(button(root, 'Next round'))
  expect(saved().hp).toBe(hp - 1)
  if (hp === -9) expect(injuryStatus(saved()).phase).toBe('dead')
})

test('Pending recovery · death cancels outstanding cost but not the spent action after GM correction', () => {
  const dead = reserveAttack({ ...hero, hp: -10 })
  expect(advanceAbilities(dead, { type: 'round' }).updated.hp).toBe(-10)
  const root = interrupt(-10)
  expect(button(root, finish)).toBeUndefined()
  expect(saved().hp).toBe(-10)
  edit(root, 2)
  expect(root.querySelector('[aria-label="Roll Unarmed attack"]')).toBeNull()
  click(button(root, 'Next round'))
  expect(saved().hp).toBe(2)
  expect(root.querySelector('[aria-label="Roll Unarmed attack"]')).toBeTruthy()
})

test('Pending recovery · legacy Constitution death clears the pending attack only', () => {
  const drain = { name: 'Drain', kind: 'consumable', id: 'drain',
    effects: [{ op: 'add', target: 'ability.constitution.score', value: -12 }] }
  saveCharacter(localStorage, reserveAttack({ ...hero, hp: 4, conditions: [drain], abilityUses: { 'day:other': 1 } }))
  expect(injuryStatus(saved()).phase).toBe('dead')
  expect(saved().abilityUses).toEqual({ 'day:other': 1, 'round:disabled-action': 1 })
})
