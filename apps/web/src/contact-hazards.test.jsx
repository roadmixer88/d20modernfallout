// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'

function open(ranks = 4.5) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'storm', created: true,
    skills: [{ name: 'Survival', ranks, abilityMod: '+1', total: '+6' }] })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'campaign')
  const panel = root.querySelector('.contact-hazards')
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name=' + key + ']')
  return { field, set: (key, value) => changeValue(field(key), String(value)),
    result: () => panel.querySelector('[role=status]').textContent }
}

test('Contact hazards · splash and immersion damage per round and untrained rain warning', () => {
  const { field, set, result } = open()
  for (const level of [0, 1, 2]) {
    set('level', level)
    expect(result()).toContain((level + 1) + 'd6 damage per round')
    click(field('immersion'))
    expect(result()).toContain((level + 1) + 'd10 damage per round')
  }
  set('hazard', 'Acid rain')
  expect(field('spot')).toBeNull()
  expect(result()).toContain('Need 5 Survival ranks')
})

test('Contact hazards · every voltage, half damage, insulation and failed saves', () => {
  const { field, set, result } = open()
  set('hazard', 'Electricity')
  for (const [i, dice, dc, damage] of [[0, '1d3', 10, 3], [1, '2d6', 15, 7], [2, '4d6', 15, 9], [3, '8d6', 20, 15]]) {
    set('level', i)
    expect(result()).toBe(dice + ' damage · Fortitude DC ' + dc)
    set('save', 'pass')
    set('roll', 99)
    expect(result()).toContain('Enter damage')
    set('roll', damage)
    expect(result()).toContain('Apply ' + Math.floor(damage / 2))
    click(field('insulated'))
    expect(result()).toContain('No damage')
    set('save', 'fail')
    expect(result()).toContain('Apply ' + damage)
  }
})

test('Contact hazards · rain warning, first round and ordinary cover', () => {
  const { field, set, result } = open(5)
  set('hazard', 'Acid rain')
  set('spot', 9)
  expect(result()).toContain('No warning')
  set('spot', 10)
  expect(result()).toContain('20 minutes')
  set('spot', 13)
  expect(result()).toContain('26 minutes of warning · No damage')
  click(field('later'))
  expect(result()).toContain('1d3−1')
  click(field('covered'))
  expect(result()).toContain('No damage')
})
