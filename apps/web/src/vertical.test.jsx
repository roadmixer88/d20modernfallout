// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'

function open(name, ranks = 3, hp = 10) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'vertical', hp, feats: [], conditions: [],
    armor: [], inventory: [{ id: 'suit', name: 'Suit', quantity: 1, customEquipment: {
      name: 'Suit', kind: 'armor', equipmentBonus: 3, nonproficientBonus: 1, dr: 0, stockUnit: 'armor', category: 'light', armorPenalty: -2, speedFeet: 20, weightLb: 4,
    } }], equipped: { armorId: 'suit' },
    skills: [{ name, ranks, total: '+5', abilityMod: '+2', armorPenalty: true }] })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  changeValue(root.querySelector('#skill-search'), name)
  const panel = root.querySelector('.vertical-check')
  click(panel.closest('.skill-row').querySelector('summary'))
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name=' + key + ']')
  return { panel, set: (key, n) => changeValue(field(key), String(n)), toggle: key => click(field(key)),
    status: () => panel.querySelector('[role=status]').textContent }
}

test('Vertical review · Balance surfaces, armor, acceleration and falls', () => {
  const { panel, status, set, toggle } = open('Balance')
  expect(status()).toContain('Modifier +3 · Up to 10 ft')
  expect(panel.textContent).toContain('Flat-footed')
  for (const [i, dc] of [10, 15, 20, 10, 10, 15].entries()) {
    set('surface', i)
    expect(status()).toContain('DC ' + dc)
  }
  toggle('crawl')
  set('die', 6)
  expect(status()).toContain('Total 14 · Fall prone')
  set('surface', 0)
  toggle('slippery')
  toggle('angled')
  expect(status()).toContain('DC 20')
  toggle('fast')
  expect(status()).toContain('Modifier −2 · Up to 20 ft')
  set('die', 18)
  expect(status()).toContain('No progress')
  set('die', 17)
  expect(status()).toContain('Fall ·')
})

test('Vertical review · Climb cumulative DC, catch, damage, line and zero gravity', () => {
  const { panel, status, set, toggle } = open('Climb')
  expect(status()).toContain('Modifier +3 · Up to 5 ft')
  expect(panel.textContent).toContain('Catch a fall · DC 10')
  for (const [i, dc] of [0, 5, 10, 15, 20, 25, 25].entries()) {
    set('surface', i)
    expect(status()).toContain('DC ' + dc)
  }
  set('surface', 7)
  expect(status()).toContain('Impossible')
  set('surface', 4)
  toggle('short')
  toggle('slippery')
  set('brace', -10)
  expect(status()).toContain('DC 10')
  set('brace', -5)
  expect(panel.textContent).toContain('Catch a fall · DC 35')
  toggle('full')
  toggle('fast')
  toggle('missing')
  expect(status()).toContain('Modifier −6 · Up to 20 ft')
  toggle('damage')
  set('die', 15)
  expect(status()).toContain('Total 14 · Fall')
  toggle('secured')
  set('die', 15)
  expect(status()).toContain('safety line')
  set('surface', 0)
  set('gravity', 'low')
  expect(status()).toContain('Modifier +13 · Up to 6.25 ft')
  set('gravity', 'high')
  expect(status()).toContain('Modifier −7 · Up to 3.75 ft')
  set('gravity', 'zero')
  expect(status()).toContain('does not apply')
})

test('Vertical review · disabled climbers cannot take a full round but can recheck after damage', () => {
  const { status, toggle, set } = open('Climb', 3, 0)
  toggle('full')
  expect(status()).toContain('Choose a move action')
  toggle('damage')
  set('die', 20)
  expect(status()).toContain('Hold position')
  toggle('damage')
  toggle('full')
  set('die', 20)
  expect(status()).toContain('Success')
})
