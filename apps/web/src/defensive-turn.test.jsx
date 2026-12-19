// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { defenseTotal } from './defense.js'
import { changeValue, click, render } from './test-dom.js'

test.each([[4, 2], [4.5, 3], [5, 3]])('Defensive turn · %s Tumble ranks, melee trades, ranged attack and round reset', (ranks, dodge) => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'guard',
    feats: [{ name: 'Combat Expertise' }], skills: [{ name: 'Tumble', ranks }] })
  const root = render(<CharacterSheet />)
  const choice = text => [...root.querySelectorAll('.attack-options label')].find(l => l.textContent.includes(text)).querySelector('input')
  const button = text => [...root.querySelectorAll('button')].find(b => b.textContent.includes(text))
  const defense = () => Number(root.querySelector('.defense-context').closest('details').querySelector('[role=status]').textContent.split(' ')[1])
  const latest = () => root.querySelector('.roll-entry').textContent
  const change = value => changeValue(root.querySelector('#section'), value)
  change('combat')
  const original = defense()
  click(choice('Fighting defensively'))
  changeValue(choice('Combat Expertise'), '1')
  change('overview')
  expect(root.querySelector('.quick-modifiers').textContent).toContain('Fighting defensively')
  click(root.querySelector('[aria-label="Roll Club attack"]'))
  expect(latest()).toMatch(/Fighting defensively.4/)
  expect(latest()).toMatch(/Combat Expertise.1/)
  change('combat')
  expect(defense()).toBe(original + dodge + 1)
  click(root.querySelector('[aria-label="Roll Ranged attack"]'))
  expect(latest()).toMatch(/Fighting defensively.4/)
  expect(latest()).not.toContain('Combat Expertise')
  const flat = [...root.querySelectorAll('.defense-context label')].find(l => l.textContent.includes('Flat-footed')).querySelector('input')
  click(flat)
  expect(defense()).toBe(original - 2)
  click(flat)
  click(button('Total Defense'))
  expect(defense()).toBe(original + 2 * dodge)
  click(button('Next round'))
  expect(choice('Fighting defensively').checked).toBe(false)
  expect(defense()).toBe(original)
})

test('Defensive turn · Master Defender stacks in qualifying armor (Future PDF p. 21)', () => {
  const actor = { ...sampleCharacter, classes: [{ name: 'Dreadnought', levels: 7 }], skills: [] }
  const stat = actor.play.find(([name]) => name === 'Defense')
  for (const category of ['light', 'medium', 'heavy', 'powered']) {
    const total = fightingDefensively => defenseTotal({ ...actor, combatChoices: { fightingDefensively } }, stat, { category }, {})[1]
    expect(total(true) - total(false)).toBe(category === 'light' ? 2 : 6)
  }
})
