// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'

function setup(ranks = 1, options = {}) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'jumper', feats: [{ name: 'Run' }],
    skills: [{ name: 'Jump', ranks, total: '+4', abilityMod: '+2' }], ...options })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  changeValue(root.querySelector('#skill-search'), 'Jump')
  const panel = root.querySelector('.jump-check')
  click(panel.closest('.skill-row').querySelector('summary'))
  click(panel.querySelector('summary'))
  const set = (name, value) => changeValue(panel.querySelector('[name=' + name + ']'), String(value))
  set('speed', 30)
  return { panel, set, result: () => panel.querySelector('[role=status]').textContent,
    task: value => changeValue(panel.querySelector('select'), value) }
}

test('Jump review · running start, Run competence, speed, catching an edge and landing', () => {
  const { panel, set, result } = setup()
  set('feet', 30)
  expect(result()).toContain('DC 70 · Speed adjustment 0 · Run +2')
  click(panel.querySelector('[name=running]'))
  for (const ft of [5, 10, 15, 20, 25, 30]) {
    set('feet', ft)
    expect(result()).toContain('DC ' + (ft + 5) + ' ·')
  }
  set('check', 28)
  expect(result()).toContain('Fall.')
  set('check', 29)
  expect(result()).toContain('Reflex DC 15')
  set('check', 33)
  expect(result()).toContain('Land upright')
  set('speed', 20)
  expect(result()).toContain('exceeds')
  set('feet', 10)
  expect(result()).toContain('adjustment -6')
  set('speed', 40)
  expect(result()).toContain('adjustment 4')
})

test('Jump review · high jump table and standing reach by size', () => {
  const { panel, set, task, result } = setup()
  task('High')
  expect(result()).toContain('DC 44')
  click(panel.querySelector('[name=running]'))
  for (const [i, dc] of [6, 10, 14, 18, 22, 26, 30, 34].entries()) {
    set('feet', i + 1)
    expect(result()).toContain('DC ' + dc + ' ·')
  }
  for (const [i, option] of [...panel.querySelectorAll('[name=size] option')].entries()) {
    set('size', option.value)
    expect(result()).toContain('Standing reach ' + [128,64,32,16,8,4,2,1,0.5][i] + ' ft')
  }
  set('size', 'Large')
  click(panel.querySelector('[name=longBody]'))
  expect(result()).toContain('Standing reach 8 ft')
  set('check', 33)
  expect(result()).toContain('starting square')
  set('check', 34)
  expect(result()).toContain('DC 15 Climb')
})

test('Jump review · untrained landing, hop movement and effective fall', () => {
  const { set, task, result } = setup(0)
  set('check', 22)
  expect(result()).toContain('Land prone')
  set('check', 23)
  expect(result()).toContain('Land upright')
  task('Hop')
  expect(result()).toContain('Spend 10 ft')
  task('Down')
  set('feet', 25)
  set('check', 14)
  expect(result()).toContain('Effective fall 25 ft')
  set('check', 15)
  expect(result()).toContain('Effective fall 15 ft')
})

test.each([1, 2])('Jump review · Run competes with occupation +%s and high jumps use hero size', amount => {
  const { panel, set, result, task } = setup(1, { size: 'Large',
    skillModifiers: { 'core.skill.jump': [{ source: 'Occupation competence bonus', amount }] } })
  set('feet', 30)
  click(panel.querySelector('[name=running]'))
  set('check', 33)
  expect(result()).toContain('Total ' + (35 - amount))
  expect(result()).toContain('Reflex DC 15')
  task('High')
  expect(panel.querySelector('[name=size]').value).toBe('Large')
})

test('Jump review · negative recorded modifier still allows Run', () => {
  const { set, result } = setup(1, { skills: [{ name: 'Jump', ranks: 1, total: '−3', abilityMod: '−4' }] })
  set('check', 12)
  expect(result()).toContain('Total 14')
})
