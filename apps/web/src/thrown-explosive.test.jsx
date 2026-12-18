// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { throwPlan, landingOffset, landingDie } from '../../../packages/rules/thrown-explosive.js'
import { pendingAttack } from '../../../packages/rules/injury-recovery.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'

const hero = { ...sampleCharacter, id: 'pitcher', created: true, feats: [], conditions: [] }

test('Thrown explosive · range penalties, Far Shot and diagram boundaries (Core pp. 149–150)', () => {
  const plan = distance => throwPlan(hero, 10, distance)
  expect(plan(-1)).toBeUndefined()
  expect(throwPlan(hero, 0, 5)).toBeUndefined()
  expect(plan(10).near).toBe(true)
  expect(plan(11)).toMatchObject({ rows: [['Range penalty', -2]], scatter: 8 })
  expect(plan(30)).toMatchObject({ rows: [['Range penalty', -6]], scatter: 8 })
  expect(plan(31).scatter).toBe(12)
  expect(plan(50).scatter).toBe(12)
  expect(plan(51).beyond).toBe(true)
  const trained = { feats: [{ name: 'Far Shot' }, { name: 'Point Blank Shot' }] }
  expect(throwPlan(trained, 10, 20).near).toBe(true)
  expect(throwPlan(trained, 10, 30).rows).toEqual([['Range penalty', -2], ['Point Blank Shot', 1]])
  expect(throwPlan(trained, 10, 31).rows).toEqual([['Range penalty', -2]])
  const entry = (natural, result, exposed = false) => ({ roll: { dice: [natural] }, result, exposed })
  expect(landingDie(8, entry(1, 15))).toBe(8)
  expect(landingDie(12, entry(2, 15, true))).toBe(12)
  expect(landingDie(12, entry(20, 8))).toBe(4)
  expect(landingDie(8, entry(8, 10))).toBe(4)
  for (const [sides, expected] of [
    [4, [[1,1],[1,-1],[-1,-1],[-1,1]]],
    [8, [[1,3],[3,1],[3,-1],[1,-3],[-1,-3],[-3,-1],[-3,1],[-1,3]]],
    [12, [[1,5],[3,3],[5,1],[5,-1],[3,-3],[1,-5],[-1,-5],[-3,-3],[-5,-1],[-5,1],[-3,3],[-1,5]]],
  ]) expected.forEach(([x,y], i) => expect(landingOffset(sides, i + 1)).toEqual({ east: x * 2.5, north: y * 2.5 }))
})

function open(distance, changes = {}) {
  saveCharacter(localStorage, { ...hero, ...changes })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  click(root.querySelector('.special-attacks summary'))
  const view = root.querySelector('.thrown-explosive')
  click(view.querySelector('summary'))
  const [base, range] = view.querySelectorAll('input')
  changeValue(base, '10')
  changeValue(range, String(distance))
  return { root, view, submit: () => click(view.querySelector('button')),
    ap: () => [...root.querySelectorAll('button')].find(b => b.textContent === 'Spend 1 AP') }
}

const aid = { kind: 'ability', id: 'aim', name: 'Aim', duration: 'roll',
  effects: [{ target: 'attack.roll', op: 'add', value: 1 }] }

test.each([10, 15])('Thrown explosive · species weapon limits apply at %i ft (Fallout pp. 9, 13–14)', distance => {
  const first = open(distance, { species: 'Deathclaw' })
  expect(first.view.querySelector('button').disabled).toBe(true)
  expect(first.view.textContent).toContain('cannot use weapons')
})

test('Thrown explosive · Super Mutant needs a Large ranged weapon', () => {
  const { view } = open(10, { species: 'Super Mutant' })
  const size = view.querySelector('select')
  changeValue(size, 'Medium')
  expect(view.querySelector('button').disabled).toBe(true)
  changeValue(size, 'Large')
  expect(view.querySelector('button').disabled).toBe(false)
})

test('Thrown explosive · an intervening roll preserves the original scatter result', () => {
  const { root, view, submit } = open(15)
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(.99)
  try {
    submit()
    click(root.querySelector('[aria-label="Roll Melee attack"]'))
    expect(view.textContent).toContain('Ranged 3 vs Defense 10')
    submit()
    expect(view.textContent).toContain('2.5 ft west and 7.5 ft north')
  } finally { random.mockRestore() }
})

test('Thrown explosive · near throw reserves disabled action without spending an attack bonus', () => {
  const { view, submit } = open(10, { hp: 0, conditions: [aid] })
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    submit()
    expect(view.textContent).toContain('Northwest corner')
    expect(view.querySelector('button').disabled).toBe(true)
    const saved = loadCharacter(localStorage)
    expect(saved.conditions).toEqual([aid])
    expect(pendingAttack(saved)).toBe(true)
  } finally { random.mockRestore() }
})

test('Thrown explosive · delayed landing honors AP and spends one attack bonus', () => {
  const { view, submit, ap } = open(15, { conditions: [aid] })
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.25).mockReturnValue(.99)
  try {
    submit()
    expect(view.textContent).toContain('Ranged 9 vs Defense 10')
    expect(loadCharacter(localStorage).conditions).toEqual([])
    click(ap())
    expect(view.textContent).toContain('Ranged 15 vs Defense 10')
    submit()
    expect(view.textContent).toContain('Northwest corner')
    expect(loadCharacter(localStorage).actionPoints).toBe(3)
    expect(ap()).toBeUndefined()
  } finally { random.mockRestore() }
})

test.each([[30, 7.5], [31, 12.5]])('Thrown explosive · disabled long throw resolves scatter at %i ft', (distance, north) => {
  const { view, submit } = open(distance, { hp: 0 })
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    submit()
    expect(pendingAttack(loadCharacter(localStorage))).toBe(true)
    submit()
    expect(view.textContent).toContain('2.5 ft east and ' + north + ' ft north')
    expect(view.querySelector('button').disabled).toBe(true)
  } finally { random.mockRestore() }
})
