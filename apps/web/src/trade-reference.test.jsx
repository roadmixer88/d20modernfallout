// @vitest-environment jsdom
import React, { act } from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { factionTechnology } from '../../../packages/compendium/faction-technology.js'
import { wealthReference } from '../../../packages/rules/wealth.js'

async function open(method) {
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  const panel = root.querySelector('.transactions')
  click(panel.querySelector('summary'))
  changeValue(panel.querySelector('select'), method)
  return panel
}

test('Faction reference · 16 communities match the campaign and never grant access', async () => {
  const rules = readFileSync(resolve(import.meta.dirname, '../../../docs/fallout-ruleset.md'), 'utf8')
  const panel = await open('issue')
  const choose = panel.querySelector('[aria-label="Faction or community"]')
  const boxes = () => panel.querySelectorAll('.faction-issue input[type=checkbox]')
  expect(choose.options).toHaveLength(17)
  for (const [name, level, description] of factionTechnology) {
    expect(rules).toContain('| ' + [name, level, description].join(' | ') + ' |')
    changeValue(choose, name)
    expect(panel.textContent).toContain('Primary PL ' + level + ' · ' + description)
    expect(boxes()[0].checked).toBe(false)
    expect(boxes()[1].checked).toBe(false)
    click(boxes()[0])
    click(boxes()[1])
  }
  changeValue(choose, '')
  expect(panel.textContent).not.toContain('Primary PL')
  expect(panel.querySelector('.faction-issue button')).toBeNull()
})

test('Wealth reference · all brackets and 20 level benchmarks are descriptive only', async () => {
  const levels = Array.from({ length: 20 }, (_, i) => wealthReference(0, i + 1).typical)
  expect(levels).toEqual([7, 5, 6, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 16])
  for (const [low, high, condition] of [[0, 0, 'Impoverished or in debt'], [1, 4, 'Struggling'],
    [5, 10, 'Middle class'], [11, 15, 'Affluent'], [16, 20, 'Wealthy'], [21, 30, 'Rich'], [31, 100, 'Very rich']]) {
    for (const wealth of [low, high]) expect(wealthReference(wealth, 1).condition).toBe(condition)
  }
  const before = loadCharacter(localStorage)
  const panel = await open('buy')
  expect(panel.textContent).toContain('Current Wealth 3 · Struggling')
  expect(panel.textContent).toContain('Typical Wealth at level 3 is +6')
  expect(loadCharacter(localStorage).saves).toEqual(before.saves)
})
