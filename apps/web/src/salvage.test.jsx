// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { salvageTargets, salvagePlan, finishSalvage, salvageBlock } from '../../../packages/rules/salvage.js'
import { wealthBonus } from '../../../packages/rules/workshop.js'
import { activationCheck } from './ability-activation.js'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, loadSheet, saveCharacter } from './character-storage.js'

const hero = { ...sampleCharacter, created: true, id: 'wrecks', feats: [{ name: 'Salvage' }] }
const load = () => loadCharacter(localStorage)

test('Salvage feat · retry in a stale tab cannot credit another hero for the same wreck', () => {
  const pending = name => ({ ...hero, id: name, salvageCheck: { name, total: 15, ...salvageTargets[0] } })
  saveCharacter(localStorage, pending('Old Mill'))
  saveCharacter(localStorage, pending('OLD  MILL'))
  const a = loadSheet(localStorage)
  const b = loadSheet(localStorage)
  function resolve(sheet, i) {
    return saveCharacter(localStorage, finishSalvage(sheet.roster[i], sheet.roster), [], sheet.blocked, sheet.versions)
  }
  expect(resolve(a, 0)).toBe('Saved.')
  expect(resolve(b, 1)).toContain('another tab')
  const current = loadSheet(localStorage)
  expect(current.roster.map(wealthBonus)).toEqual([4, 3])
  expect(resolve(current, 1)).toBe('Saved.')
  expect(loadSheet(localStorage).roster.map(wealthBonus)).toEqual([4, 3])
})

test('Salvage feat · AP after switching characters updates the correct pending check', () => {
  saveCharacter(localStorage, { ...hero, id: 'other' })
  saveCharacter(localStorage, hero)
  const { field, submit, button, view } = open('switch')
  changeValue(field('wreck'), 'Bridge')
  click(field('confirmed'))
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.35).mockReturnValue(.99)
  try {
    submit()
    expect(load().salvageCheck.total).toBe(14)
    const select = view.ownerDocument.querySelector('.creation-entry select')
    changeValue(select, 'other')
    changeValue(select, hero.id)
    click(button('Spend 1 AP'))
    expect(load().salvageCheck.total).toBe(20)
    expect(load().actionPoints).toBe(3)
  } finally { random.mockRestore() }
})
function open(key) {
  const root = render(<CharacterSheet key={key} />)
  changeValue(root.querySelector('#section'), 'skills')
  const view = root.querySelector('.salvage')
  if (view && !view.open) click(view.querySelector('summary'))
  const field = name => view.querySelector('[name="' + name + '"]')
  const submit = () => click(view.querySelector('button'))
  const button = text => [...root.querySelectorAll('button')].find(b => b.textContent.includes(text))
  return { view, field, submit, button }
}

test('Salvage feat · eight machine profiles and Search boundaries (Future p. 14)', () => {
  expect(salvageTargets.map(t => [t.type, t.minutes, t.dc, t.gain])).toEqual([
    ['Vehicle · Huge or smaller', 30, 15, 1], ['Vehicle · Gargantuan', 60, 20, 2],
    ['Vehicle · Colossal', 180, 25, 3], ['Robot · Tiny or smaller', 10, 20, 1],
    ['Robot · Small to Large', 30, 25, 2], ['Robot · Huge or bigger', 60, 30, 3],
    ['Cybernetic attachment · Replacement', 10, 15, 1], ['Cybernetic attachment · Enhancement', 30, 20, 2],
  ])
  for (const { type, dc, minutes, gain } of salvageTargets) {
    const finish = (total, failed = false) => finishSalvage({
      ...hero, salvageCheck: { type, minutes, name: 'Gate', total, failed },
    }, [])
    expect(wealthBonus(finish(dc - 1))).toBe(3)
    expect(wealthBonus(finish(dc, true))).toBe(3)
    expect(wealthBonus(finish(dc))).toBe(3 + gain)
    expect(salvagePlan(hero, type, 20).minutes).toBe(minutes * 20)
  }
  expect(salvageBlock({ ...hero, hp: -11 }, [], 'Gate')).toBeTruthy()
  expect(salvageBlock({ ...hero, saves: [] }, [], 'Gate')).toContain('Wealth')
  expect(salvagePlan(hero, 'Starship', 0)).toBeUndefined()
  saveCharacter(localStorage, { ...hero, feats: [], classes: [{ name: 'Salvager', levels: 8 }] })
  expect(open('untrained').view).toBeNull()
})

test('Salvage feat · Technosavant competence competes once and level 8 halves time (Future p. 33)', () => {
  function search(levels, other = 0) {
    const actor = { ...hero, classes: [{ name: 'Technosavant', levels }],
      conditions: [{ name: 'Skilled Salvager', kind: 'ability',
        effects: [{ target: 'skill.search.check', op: 'add', value: other, bonusType: 'competence' }] }] }
    const { minutes, bonuses } = salvagePlan(actor, salvageTargets[0].type, 10)
    return [activationCheck(actor, { skill: 'search', bonuses }).modifier, minutes]
  }
  expect(search(3)).toEqual([6, 30])
  expect(search(4)).toEqual([8, 30])
  expect(search(7)).toEqual([9, 30])
  expect(search(8, 4)).toEqual([10, 15])
  expect(search(8, 6)).toEqual([12, 15])
})

test('Salvage feat · retry requires fresh time and one award survives reload and roster changes', () => {
  saveCharacter(localStorage, hero)
  const { field, submit, view } = open('retry')
  changeValue(field('wreck'), 'Old  Mill')
  changeValue(field('machine'), salvageTargets[7].type)
  changeValue(field('method'), '10')
  click(field('confirmed'))
  click(field('safe'))
  submit()
  expect(load().salvageCheck.total).toBe(16)
  submit()
  expect(wealthBonus(load())).toBe(3)
  expect(view.textContent).toContain('Spend the time again')
  expect(field('confirmed').checked).toBe(false)
  changeValue(field('method'), '20')
  expect(view.textContent).toContain('600 min')
  submit()
  expect(load().salvageCheck).toBeUndefined()
  click(field('confirmed'))
  click(field('safe'))
  submit()
  open('pending').submit()
  expect(wealthBonus(load())).toBe(5)
  expect(load().salvaged).toHaveLength(1)
  for (const key of ['same', 'other']) {
    if (key === 'other') saveCharacter(localStorage, { ...hero, id: key })
    const again = open(key)
    changeValue(again.field('wreck'), '  OLD mill ')
    expect(again.view.textContent).toContain('already been salvaged')
    expect(again.view.querySelector('button').disabled).toBe(true)
  }
})

test('Salvage feat · AP adjustment and one-use bonus persist on an advanced sample', () => {
  const sample = { ...hero, id: sampleCharacter.id, created: false, level: 8, advancementHistory: [],
    conditions: [{ kind: 'ability', duration: 'roll', id: 'aid', name: 'Aid',
      effects: [{ target: 'skill.search.check', op: 'add', value: 2 }] }] }
  saveCharacter(localStorage, sample)
  const { field, submit, button } = open('roll')
  changeValue(field('wreck'), 'Bridge')
  click(field('confirmed'))
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.25).mockReturnValue(.99)
  try {
    submit()
    expect(load().conditions).toEqual([])
    expect(load().salvageCheck.total).toBe(14)
    click(button('Spend 1 AP'))
    expect(load().actionPoints).toBe(3)
    expect(load().salvageCheck.total).toBeGreaterThanOrEqual(15)
    submit()
    expect(button('Spend 1 AP')).toBeUndefined()
    expect(wealthBonus(load())).toBe(4)
    expect(open('reload').view.textContent).toContain('Bridge')
  } finally { random.mockRestore() }
})
