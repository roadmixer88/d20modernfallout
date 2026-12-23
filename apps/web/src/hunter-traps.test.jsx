// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { hunterTraps, trapStep } from '../../../packages/rules/hunter-traps.js'

const hero = levels => ({ ...sampleCharacter, id: 'hunter', created: true, level: 12,
  classes: [{ name: 'Strong', levels: 12 - levels }, { name: 'Hunter/Warrior', levels }] })

function open(key) {
  const root = render(<CharacterSheet key={key} />)
  changeValue(root.querySelector('#section'), 'skills')
  const view = root.querySelector('.hunter-traps')
  if (view) click(view.querySelector('summary'))
  return view
}

test('Hunter traps · profiles follow class level and Fallout p. 41, FALLOUT-33', () => {
  saveCharacter(localStorage, hero(4))
  expect(open('low')).toBeNull()
  expect(hunterTraps(hero(5))).toHaveLength(2)
  expect(hunterTraps(hero(7))).toHaveLength(2)
  expect(hunterTraps(hero(8)).map(p => [p.id, p.rounds, p.dc, p.escape, p.targets, p.dice])).toEqual([
    ['single-snare', 4, 20, 20, 1, undefined], ['single-damage', 4, 20, 20, 1, '3d6'],
    ['group-snare', 4, 15, 15, 3, undefined], ['group-damage', 4, 15, 15, 3, '1d6'],
    ['snare', 2, 10, 10, 1, undefined], ['damage', 2, 10, undefined, 1, '1d6'],
  ])
  expect(trapStep(hero(7), { type: 'set', name: 'Door', ready: true, profile: 'single-damage' })).toBeUndefined()
})

test('Hunter traps · setup and resolution survive sample advancement and incapacitation', () => {
  const sample = { ...hero(8), id: sampleCharacter.id, created: false, advancementHistory: [] }
  const setup = { type: 'set', name: 'Gate', ready: true, profile: 'snare' }
  expect(saveCharacter(localStorage, trapStep(sample, setup))).toBe('Saved.')
  const restored = loadCharacter(localStorage)
  expect(restored.hunterTraps[0].status).toBe('active')
  const dead = { ...restored, hp: -11 }
  expect(trapStep(dead, { ...setup, name: 'Door' })).toBeUndefined()
  const triggered = trapStep(dead, { type: 'trigger', name: 'Gate', count: 0 })
  expect(saveCharacter(localStorage, triggered)).toBe('Saved.')
  expect(loadCharacter(localStorage).hunterTraps[0].status).toBe('triggered')
})

test('Hunter traps · setup and resolution persist independently across reload (Fallout p. 41)', () => {
  saveCharacter(localStorage, hero(8))
  let view = open('set')
  const find = selector => view.querySelector(selector)
  const set = () => click(find('button:not(.inline-roll)'))
  expect(view.textContent).toContain('Medium or Large')
  changeValue(find('[name=location]'), 'Bridge')
  click(find('[name=ready]'))
  changeValue(find('select'), 'single-damage')
  set()
  expect(loadCharacter(localStorage).hunterTraps).toBeUndefined()
  click(find('[name=ready]'))
  set()
  changeValue(find('select'), 'snare')
  changeValue(find('[name=location]'), 'Bridge')
  click(find('[name=ready]'))
  set()
  expect(view.textContent).toContain('unique trap name')
  changeValue(find('[name=location]'), 'Road')
  set()
  view = open('trigger')
  expect(view.textContent).toContain('2 active')
  click(find('fieldset:last-child form button[type=button]'))
  changeValue(find('[name=count]'), '1')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try { click(find('fieldset button:not(.inline-roll)')) } finally { random.mockRestore() }
  view = open('check')
  expect(view.textContent).toContain('Road · disabled')
  expect(view.textContent).toContain('Bridge · triggered')
  expect(view.textContent).toContain('Damage in target order · 18')
  expect(find('[name=count]')).toBeNull()
  click(find('fieldset button:not(.inline-roll)'))
  expect(loadCharacter(localStorage).hunterTraps).toHaveLength(2)
  click(find('fieldset button:not(.inline-roll)'))
  expect(loadCharacter(localStorage).hunterTraps.map(t => t.name)).toEqual(['Road'])
})

test('Hunter traps · group damage rolls once per confirmed creature and never repeats (FALLOUT-33)', () => {
  const active = trapStep(hero(8), { type: 'set', profile: 'group-damage', name: 'Pass', ready: true })
  const trigger = { type: 'trigger', name: 'Pass', count: 3 }
  const roll = vi.fn().mockReturnValueOnce(1).mockReturnValueOnce(4).mockReturnValueOnce(6)
  for (const count of [-1, 1.5, 4]) expect(trapStep(active, { ...trigger, count }, roll)).toBeUndefined()
  const result = trapStep(active, trigger, roll)
  expect(result.hunterTraps[0].damage).toEqual([1, 4, 6])
  expect(trapStep(result, trigger, roll)).toBeUndefined()
  expect(roll.mock.calls.map(([spec]) => spec.dice)).toEqual(['1d6', '1d6', '1d6'])
})
