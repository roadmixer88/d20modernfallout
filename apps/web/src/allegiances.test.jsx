// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { reviewAllegiances } from '../../../packages/rules/allegiances.js'
import { buildCharacter, creationContext, initialDraft, stepProblems } from './character-creation.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { click, render } from './test-dom.js'

// Core PDF pp. 38–39.
test('creation checks the adjusted scores, pledge limit and priority order', () => {
  const rolled = { STR: 12, DEX: 12, CON: 12, INT: 3, WIS: 12, CHA: 12 }
  const draft = { ...initialDraft, method: 'rolled', rolled, className: 'Strong', species: 'Deathclaw',
    traits: ['Domesticated'], allegiance: 'A' }
  const context = creationContext(draft)
  expect(stepProblems(4, draft, context).allegiance).toMatch(/Intelligence and Wisdom/)
  expect(() => buildCharacter(draft, context)).toThrow(/Intelligence and Wisdom/)
  expect(reviewAllegiances('A', { INT: 10, WIS: 2 }).error).toBeTruthy()
  expect(reviewAllegiances('', { INT: 1, WIS: 2 }, ['A']).names).toEqual([])
  const eligible = { ...draft, rolled: { ...rolled, INT: 12 }, allegiance: 'A\nB\nC\nD' }
  const good = creationContext(eligible)
  expect(stepProblems(4, eligible, good).allegiance).toMatch(/three/)
  expect(buildCharacter({ ...eligible, allegiance: ' B\nA\n\nB\nC' }, good).allegiances).toEqual(['B', 'A', 'C'])
})

test('level-up counts new pledges even when replacing abandoned allegiances', () => {
  const scores = { INT: 3, WIS: 3 }
  expect(reviewAllegiances('A\nB', scores, []).error).toMatch(/only one/)
  expect(reviewAllegiances('A\nB', scores, ['C', 'D']).error).toMatch(/only one/)
  expect(reviewAllegiances('B\nC\nA', scores, ['A', 'B']).names).toEqual(['B', 'C', 'A'])
})

test.each([false, true])('abandon an allegiance and restore the remaining list (created %s)', created => {
  const allegiances = ['River Town', 'Minutemen', 'West', 'North']
  saveCharacter(localStorage, { ...sampleCharacter, id: 'ally', created, allegiances })
  const sheet = render(<CharacterSheet />)
  click([...sheet.querySelectorAll('.tabs button')].find(b => b.textContent === 'Campaign & notes'))
  const summary = sheet.querySelector('summary[aria-label="Abandon River Town"]')
  expect(sheet.textContent).toContain('more than three allegiances')
  expect(loadCharacter(localStorage).allegiances).toEqual(allegiances)
  click(summary)
  click(summary.parentElement.querySelector('button'))
  expect(loadCharacter(localStorage).allegiances).toEqual(allegiances.slice(1))
})
