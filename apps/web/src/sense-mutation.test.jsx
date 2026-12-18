// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { senseOutcome, spotCircumstances } from '../../../packages/rules/sense-mutation.js'

const hero = { ...sampleCharacter, id: 'watcher', created: true, feats: [{ name: 'Sense Mutation' }], actionPoints: 2 }
const load = () => loadCharacter(localStorage)
function open(key) {
  const root = render(<CharacterSheet key={key} />)
  changeValue(root.querySelector('#section'), 'skills')
  const view = root.querySelector('.sense-mutation')
  if (view) click(view.querySelector('summary'))
  const field = name => view.querySelector('[name="' + name + '"]')
  const button = name => [...root.querySelectorAll('button')].find(b => b.textContent === name)
  const prepare = (name, feet = '30') => {
    changeValue(field('subject'), name)
    changeValue(field('feet'), feet)
    click(field('ready'))
  }
  return { view, field, button, prepare, roll: view?.querySelector('button') }
}

test('Sense Mutation · disclosure margins, Jinx, tied key scores and distance (Apocalypse pp. 59–60, Core p. 74)', () => {
  const check = (total, charisma, failed) => senseOutcome({ total, wisdom: 14, failed }, 10, true, charisma)
  expect(check(10).blocked).toBe(true)
  expect(check(11).text).toContain('No information')
  expect(check(15).text).toContain('Compare')
  expect(check(15, 14).text).toContain('Reroll')
  expect(check(15, 15).text).toContain('No information')
  expect(check(15, 13).text).toContain('whether')
  expect(check(19).text).toContain('whether')
  expect(check(20).text).toContain('drawbacks')
  expect(check(24).text).not.toContain('major')
  expect(check(25).text).toContain('major')
  expect(check(25, 12, true).text).toContain('No information')
  expect(spotCircumstances(9, false)).toEqual([])
  expect(spotCircumstances(10, true).map(row => row[1])).toEqual([-1, -5])
})

test('Sense Mutation · feat, full round and range gate a living-target Spot check and target lock survives reload', () => {
  saveCharacter(localStorage, { ...hero, feats: [] })
  expect(open('none').view).toBeNull()
  saveCharacter(localStorage, { ...hero, hp: 0 })
  const disabled = open('disabled')
  disabled.prepare('Ash')
  expect(disabled.roll.disabled).toBe(true)
  saveCharacter(localStorage, { ...hero, conditions: [
    { id: 'berry-mentats', name: 'Berry Mentats', effects: [{ op: 'add', target: 'skill.check', value: 2,
      scope: { skill: 'spot', target: 'living creature', maxDistanceFeet: 30, excludesTotalCover: true } }] },
  ] })
  const first = open('start')
  first.prepare('Ash  One', '31')
  expect(first.roll.disabled).toBe(true)
  changeValue(first.field('feet'), '30')
  expect(first.roll.textContent).toContain('-3')
  click(first.field('living'))
  expect(first.button('Take 10 · 9').disabled).toBe(true)
  click(first.field('permission'))
  click(first.button('Take 10 · 9'))
  expect(load().senseMutation.total).toBe(9)
  const next = open('pending')
  changeValue(next.field('disguise'), '9')
  click(next.field('different'))
  click(next.button('Resolve Sense Mutation'))
  expect(next.view.textContent).toContain('Wait 24 hours')
  const again = open('lock')
  again.prepare(' ash one ')
  expect(again.roll.disabled).toBe(true)
  changeValue(again.field('subject'), 'Ash Two')
  expect(again.field('ready').checked).toBe(false)
  click(again.field('ready'))
  expect(again.roll.disabled).toBe(false)
  changeValue(again.field('subject'), 'Ash One')
  click(again.field('ready'))
  click(again.button('New day'))
  expect(again.roll.disabled).toBe(false)
  click(again.field('permission'))
  click(again.button('Take 10 · 7'))
  changeValue(again.field('gm'), 'blocked')
  click(again.button('Resolve Sense Mutation'))
  expect(load().abilityUses['day:sense-mutation:ash one']).toBe(1)
})

test('Sense Mutation · mastery permits taking 10 during activity but retains the Spot penalty', () => {
  const trained = { ...hero, skills: [{ name: 'Spot', ranks: 2, ability: 'WIS', abilityMod: '+0' }] }
  for (const mastery of [false, true]) {
    saveCharacter(localStorage, { ...trained, specialAbilities: mastery ? [{ name: 'Skill Mastery', option: 'Spot' }] : [] })
    const view = open(String(mastery))
    view.prepare('Ash', '5')
    click(view.field('busy'))
    expect(view.button('Take 10 · 7').disabled).toBe(!mastery)
  }
})

test('Sense Mutation · AP changes the pending Spot total before finalization and consumes one-use bonuses once', () => {
  saveCharacter(localStorage, { ...hero, conditions: [{ id: 'sweep', kind: 'ability', duration: 'roll', name: 'Sweep',
    effects: [{ op: 'add', target: 'skill.spot.check', value: 4 }] }] })
  const first = open('ap')
  first.prepare('Pat', '5')
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.45).mockReturnValue(.99)
  try {
    click(first.roll)
    expect(load().senseMutation.total).toBe(14)
    expect(load().conditions).toEqual([])
    click(first.button('Spend 1 AP'))
    expect(load().senseMutation.total).toBe(20)
    expect(load().actionPoints).toBe(1)
    changeValue(first.field('disguise'), '10')
    click(first.button('Resolve Sense Mutation'))
    expect(first.view.textContent).toContain('major')
    expect(load().senseMutation).toBeUndefined()
  } finally { random.mockRestore() }
})
