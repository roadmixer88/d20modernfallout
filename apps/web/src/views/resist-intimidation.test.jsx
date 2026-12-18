// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { activateAbility } from '../../../../packages/rules/activations.js'
import { savingThrow } from '../../../../packages/rules/character-totals.js'
import { resistIntimidation } from '../../../../packages/rules/resist-intimidation.js'
import { saveCharacter } from '../character-storage.js'
import { CharacterSheet } from '../pages/test-sheet.jsx'
import { sampleCharacter } from '../sample.js'
import { click, render } from '../test-dom.js'

const explorer = {
  ...sampleCharacter, created: true, id: 'explorer', level: 7,
  classes: [{ name: 'Fast Hero', levels: 3 }, { id: 'future.class.explorer', name: 'Ruins Explorer', levels: 4 }],
  feats: [{ name: 'Confident' }],
}

test('FUTURE-94 and CORE-12 apply once on the defensive check, including with Resolve activated', () => {
  const active = activateAbility(explorer, [], { id: 'future.rule.explorer-resolve' }, {}).updated
  expect(savingThrow(active, 'Will', { against: 'fear' }).modifier).toBe(savingThrow(explorer, 'Will').modifier + 2)
  for (const hero of [explorer, active]) {
    const { rows, targets, modifier } = resistIntimidation(hero)
    expect(modifier).toBe(7 + 1 + 2 + 2)
    expect(rows.filter(([name]) => name === 'Resolve')).toEqual([['Resolve', 2]])
    expect(rows).toContainEqual(['Confident', 2])
    expect(targets).toContain('level.check')
    expect(targets).not.toContain('save.will')
  }
})

test('legacy manual save bonuses do not duplicate Resolve, Fearless or Confident', () => {
  const manual = (name, value, target) => ({ kind: 'custom', name, effects: [{ op: 'add', value, target }] })
  const conditions = [manual('Resolve', 2, 'save.will'), manual('Confident', 2, 'save.all')]
  const saved = { ...explorer, conditions }
  expect(resistIntimidation(saved)).toEqual(resistIntimidation(explorer))
  expect(savingThrow(saved, 'Will').modifier).toBe(5)
  const mixed = { ...explorer, classes: [...explorer.classes, { name: 'Daredevil', levels: 1 }], level: 8 }
  expect(resistIntimidation({ ...mixed, conditions: [...conditions, manual('Fearless', 4, 'save.all')] }))
    .toEqual(resistIntimidation(mixed))
})

test('Daredevil Fearless supersedes the smaller morale bonus and Dreadnought is immune', () => {
  const mixed = { ...explorer, classes: [...explorer.classes, { name: 'Daredevil', levels: 1 }], level: 8 }
  const { rows } = resistIntimidation(mixed)
  expect(rows).toContainEqual(['Fearless', 4])
  expect(rows.some(([label]) => label === 'Resolve')).toBe(false)
  const ace = { id: 'past.class.flying-ace', name: 'Flying Ace', levels: 1 }
  expect(resistIntimidation({ ...mixed, classes: [ace] }).rows).toContainEqual(['Fearless', 4])
  expect(resistIntimidation({ ...mixed, classes: [...mixed.classes, ace] }).rows).toEqual(rows)
  expect(resistIntimidation({ ...mixed, classes: [{ name: 'Dreadnought', levels: 1 }] }).immune).toBe(true)
})

test('a 1st-level Explorer adds temporary Wisdom and d20 modifiers once, with no Resolve bonus', () => {
  const character = { ...explorer, classes: [{ name: 'Ruins Explorer', levels: 1 }], level: 1,
    feats: [], temporary: { WIS: 16 }, conditions: [
      { name: 'Inspired', effects: [{ op: 'add', target: 'roll.d20', value: 2 }] },
    ] }
  expect(resistIntimidation(character).modifier).toBe(1 + 1 + 3 + 2)
  expect(resistIntimidation({ ...character, saves: [] }).modifier).toBeNull()
})

test('Overview rolls a defensive level check with a visible breakdown', () => {
  saveCharacter(localStorage, explorer)
  const sheet = render(<CharacterSheet />)
  click(sheet.querySelector('[aria-label="Roll Resist intimidation"]'))
  const panel = sheet.querySelector('.roll-history')
  expect(panel.querySelector('.roll-label').textContent).toBe('Resist intimidation')
  expect(panel.textContent).toContain('Resolve')
  expect(panel.textContent).toContain('Confident')
})
