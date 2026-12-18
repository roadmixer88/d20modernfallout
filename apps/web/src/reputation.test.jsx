// @vitest-environment jsdom
import React, { act } from 'react'
import { test, expect } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { recognition, reputationBonus } from '../../../packages/rules/reputation.js'

test('Recognition · GM confirms observer, recognition at 25 and encounter adjustments without changing the hero', async () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, conditions: [] })
  const before = loadCharacter(localStorage)
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'campaign'))
  const panel = root.querySelector('.recognition')
  click(panel.querySelector('summary'))
  const change = (name, value) => changeValue(panel.querySelector('[name="' + name + '"]'), value)
  change('observer', 'impossible')
  expect(panel.textContent).toContain('Automatic failure')
  change('observer', 'int')
  change('modifier', '3')
  change('die', '20')
  expect(panel.textContent).toContain('24 vs DC 25 · Unrecognized')
  change('observer', 'knowledge')
  change('modifier', '-1')
  change('situation', '5')
  change('die', '20')
  expect(panel.textContent).toContain('25 vs DC 25 · Recognized')
  change('reaction', 'helps')
  expect(panel.textContent).toContain('Apply +4 manually')
  change('reaction', 'hurts')
  expect(panel.textContent).toContain('Apply −4 manually')
  change('die', '21')
  expect(panel.querySelector('[name=reaction]')).toBeNull()
  expect(loadCharacter(localStorage)).toEqual(before)
})

test('Recognition · active Reputation effects count once and missing Reputation prevents a check', () => {
  const hero = { saves: [['Reputation', '+1']], conditions: [
    { kind: 'custom', active: true, effects: [{ op: 'add', target: 'stat.reputation', value: 2 }] },
  ] }
  expect(reputationBonus(hero)).toBe(3)
  const check = { observer: 'int', modifier: 2, die: 10, situation: 10 }
  expect(recognition(reputationBonus(hero), check).total).toBe(25)
  expect(recognition(reputationBonus({}), check)).toBeNull()
})
