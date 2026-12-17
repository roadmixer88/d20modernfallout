// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { advanceAbilities, blocked } from '../../../packages/rules/activations.js'
import { isDefending, startTotalDefense } from '../../../packages/rules/total-defense.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { defenseTotal } from './defense.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { click, render } from './test-dom.js'

const hero = { ...sampleCharacter, created: true, id: 'hero' }
const defense = (sheet, context) => defenseTotal(sheet, sheet.play.find(([name]) => name === 'Defense'), null, context)[1]

test.each([[4.5, 4], [5, 6]])('Total Defense with %s Tumble ranks (Core PDF pp. 76, 136, 138)', (ranks, bonus) => {
  const actor = { ...hero, skills: [{ name: 'Tumble', ranks }] }
  const { updated } = startTotalDefense(actor)
  expect(defense(updated)).toBe(defense(actor) + bonus)
  expect(defense(updated, { position: 'Pinned' })).toBe(defense(actor, { position: 'Pinned' }))
  expect(blocked(updated, {}, [])).toMatch(/Only movement/)
  expect(startTotalDefense(updated).error).toMatch(/already active/)
  expect(advanceAbilities(updated, { type: 'end', id: updated.conditions.at(-1).id }).error).toMatch(/next round/)
})

test('Total Defense adds Master Defender only in qualifying armor (Future PDF p. 21)', () => {
  const actor = { ...hero, classes: [{ name: 'Dreadnought', levels: 7 }] }
  const { updated } = startTotalDefense(actor)
  const stat = actor.play.find(([name]) => name === 'Defense')
  for (const category of ['light', 'medium', 'heavy', 'powered']) {
    const total = sheet => defenseTotal(sheet, stat, { category })[1]
    expect(total(updated) - total(actor)).toBe(category === 'light' ? 4 : 8)
  }
})

test('Total Defense persists across tabs and locks attacks until the next round (Fallout p. 91)', () => {
  saveCharacter(localStorage, hero)
  const root = render(<CharacterSheet />)
  const button = label => [...root.querySelectorAll('button')].find(b => b.textContent.includes(label))
  const attack = () => root.querySelector('[aria-label="Roll Club attack"]')
  expect(attack()).toBeTruthy()
  click(button('Total Defense'))
  expect(isDefending(loadCharacter(localStorage))).toBe(true)
  expect(attack()).toBeNull()
  expect(root.querySelector('[aria-label="Roll Fortitude"]')).toBeTruthy()
  expect(root.querySelector('[aria-label="End Total Defense"]')).toBeNull()
  click([...root.querySelectorAll('.tabs button')].find(b => b.textContent === 'Combat'))
  expect(attack()).toBeNull()
  click(button('Next round'))
  expect(isDefending(loadCharacter(localStorage))).toBe(false)
  expect(attack()).toBeTruthy()
})
