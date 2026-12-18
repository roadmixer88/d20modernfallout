// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { passiveSkillEffects } from '../../../packages/rules/passive-skills.js'
import { swimLoad } from '../../../packages/rules/carrying.js'

function open(skill, changes = {}) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'river', created: true, ...changes })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  changeValue(root.querySelector('#skill-search'), skill)
  const panel = root.querySelector('.' + skill.toLowerCase() + '-check')
  const row = panel.closest('.skill-row')
  click(row.querySelector('summary'))
  click(panel.querySelector('summary'))
  return { panel, row, set: (selector, value) => changeValue(panel.querySelector(selector), String(value)),
    result: () => panel.querySelector('[role=status]').textContent }
}

test('Water review · worn weight, stored gear and Athletic in the actual Swim modifier', () => {
  const inventory = [{ name: 'Pack', id: 'pack', weight: '4.9 lb' },
    { name: 'Coat', id: 'coat', weight: '5.1 lb', carryStatus: 'worn' },
    { name: 'Tools', id: 'spare', weight: '10 lb', carryStatus: 'stored' }]
  expect(swimLoad({ inventory })).toMatchObject({ weight: 10, penalty: -2 })
  const { row, panel } = open('Swim', { inventory, feats: [{ name: 'Athletic' }], armor: [], attacks: [] })
  expect(row.textContent).toContain('Swim gear')
  expect(row.textContent).toContain('Athletic')
  expect(panel.textContent).toContain('Known weight 10 lb')
  expect(row.querySelector('summary b').textContent).toBe(sampleCharacter.abilities.find(a => a.key === 'STR').mod)
})

test('Water review · once per round, underwater threshold and hourly failure progression', () => {
  const { panel, set, result } = open('Swim')
  for (const [water, dc] of [['Calm', 10], ['Rough', 15], ['Stormy', 20]]) {
    set('select', water)
    set('[name=total]', dc - 5)
    expect(result()).toContain('underwater')
    set('[name=total]', dc - 4)
    expect(result()).toBe('No progress.')
    set('[name=total]', dc)
    expect(result()).toBe('Swim 7.5 ft.')
  }
  click(panel.querySelector('[type=checkbox]'))
  expect(result()).toBe('Swim 15 ft.')
  set('select', 'Hourly')
  expect(panel.querySelector('[name=total]').value).toBe('')
  set('[name=total]', 19)
  for (const [n, text] of ['Fatigued', 'Exhausted', 'Unconscious and drowning'].entries()) {
    changeValue(panel.querySelectorAll('select')[1], String(n))
    expect(result()).toContain(text)
  }
  set('[name=total]', 20)
  expect(result()).toContain('No new fatigue')
})

test('Water review · count strenuous actions before the first escalating Constitution check', () => {
  const { panel, set } = open('Swim')
  click(panel.querySelector('details summary'))
  set('[name=rounds]', 8)
  set('[name=extra]', 3)
  expect(panel.textContent).toContain('1 round')
  set('[name=extra]', 4)
  expect(panel.textContent).toContain('DC 10')
  set('[name=checks]', 2)
  expect(panel.textContent).toContain('DC 12')
  set('[name=extra]', 9)
  expect(panel.textContent).toContain('cannot exceed')
})

test('Water review · Tumble thresholds, training and defensive bonuses', () => {
  const hero = { feats: [{ name: 'Acrobatic' }, { name: 'Jack of All Trades' }] }
  for (const ranks of [0, 0.5, 1]) {
    const effects = passiveSkillEffects(hero, { name: 'Tumble', ranks })
    expect(effects.some(e => e.source === 'Acrobatic')).toBe(ranks >= 1)
  }
  const { panel, set, result } = open('Tumble', { ...hero, skills: [{ name: 'Tumble', ranks: 5, abilityMod: '+2' }] })
  expect(panel.textContent).toContain('+3 dodge · Total Defense +6')
  set('input', 14)
  expect(result()).toContain('full fall')
  set('input', 15)
  expect(result()).toContain('10 ft')
  set('select', 'move')
  expect(panel.querySelector('input').value).toBe('')
  set('input', 19)
  expect(result()).toContain('provoke normally')
  set('input', 20)
  expect(result()).toContain('without provoking')
})
