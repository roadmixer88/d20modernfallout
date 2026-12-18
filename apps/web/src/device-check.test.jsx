// @vitest-environment jsdom
import React from 'react'
import { passiveSkillEffects } from '../../../packages/rules/passive-skills.js'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'

function setup(ranks = 3, feats = []) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'specialist',
    feats, temporary: { DEX: 18 }, skills: [{ name: 'Disable Device', ranks, total: '+7', abilityMod: '+2' }] })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  changeValue(root.querySelector('#skill-search'), 'Disable Device')
  const panel = root.querySelector('.device-check')
  if (!panel) return { root, panel }
  click(panel.closest('.skill-row').querySelector('summary'))
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name=' + key + ']')
  return { root, panel, result: () => panel.querySelector('[aria-live]').textContent,
    set: (key, value) => changeValue(field(key), value), toggle: key => click(field(key)) }
}

test('Device review · all ten difficulty rows, training, precision, kit and secret results', () => {
  const { root, panel, set, toggle, result } = setup()
  for (const task of ['lock', 'security']) {
    set('task', task)
    if (task === 'security') {
      expect(result()).toContain('Confirm access')
      toggle('reached')
    }
    const values = task === 'lock' ? [20, 25, 30, 40, 50] : [20, 25, 30, 35, 40]
    values.forEach((dc, i) => {
      set('quality', String(i))
      expect(result()).toContain('DC ' + dc)
    })
    expect(panel.textContent).toContain('Take 20')
  }
  expect(result()).toContain('GM modifier +3')
  toggle('complex')
  expect(result()).toContain('2d4 rounds')
  toggle('conceal')
  expect(result()).toContain('requires the electrical tool kit')
  set('tools', 'kit')
  expect(result()).toContain('DC 50 · 10 minutes · GM modifier +7')
  toggle('dex')
  expect(result()).toContain('GM modifier +9')
  expect(panel.textContent).toContain('No Take 20')
  expect(root.querySelector('.roll-entry')).toBeNull()
})

test('Device review · release gun, vehicle kit, trap, restraints and pinned technology', () => {
  const { panel, set, toggle, result } = setup()
  set('tools', 'release')
  expect(result()).toContain('automatically')
  set('quality', '1')
  expect(result()).toContain('automatically')
  set('quality', '2')
  expect(result()).toContain('DC 30')
  set('task', 'vehicle')
  expect(panel.textContent).toContain('Car opening kit')
  set('task', 'trap')
  expect(result()).toContain('DC 10 · 1 full round')
  expect(panel.textContent).toContain('trap triggers')
  set('task', 'sabotage')
  expect(panel.textContent).toContain('1d4 rounds or minutes')
  set('task', 'steel')
  expect(result()).toContain('DC 25')
  expect(panel.textContent).toContain('Escape Artist DC 35')
  set('task', 'ties')
  expect(result()).toContain('automatically fail')
  for (const task of ['robot', 'external']) {
    set('task', task)
    expect(result()).toContain('Pin')
    toggle('pinned')
    expect(result()).toContain('DC 30 · 1 full round')
  }
})

test('Device review · a saved half rank rounds up and permits a trained check', () => {
  expect(setup(0.5).panel).toBeTruthy()
})

test('Device review · Jack of All Trades permits an untrained check (Future 13)', () => {
  expect(setup(0, [{ name: 'Jack of All Trades' }]).result()).toContain('GM modifier')
})

test.each([0, 0.5, 1])('Device review · Cautious requires one rank even with Jack of All Trades at %s', ranks => {
  const { result } = setup(ranks, [{ name: 'Jack of All Trades' }, { name: 'Cautious' }])
  expect(result()).toContain('GM modifier +' + (ranks === 0.5 ? 6 : ranks >= 1 ? 5 : 3))
})

test('Device review · Cautious checks training separately for each skill', () => {
  const hero = { feats: [{ name: 'Cautious' }, { name: 'Jack of All Trades' }] }
  for (const name of ['Demolitions', 'Disable Device']) {
    const bonus = ranks => passiveSkillEffects(hero, { name, ranks }).find(effect => effect.source === 'Cautious')
    expect(bonus(0)).toBeUndefined()
    expect(bonus(0.5)).toBeUndefined()
    expect(bonus(1)).toMatchObject({ amount: 2 })
  }
})
