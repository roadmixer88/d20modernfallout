// @vitest-environment jsdom
import React, { act } from 'react'
import { test, expect, vi, afterEach } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { techDamage, techPlan } from '../../../packages/rules/tech-weapons.js'

afterEach(() => vi.restoreAllMocks())

async function open(model, feats = []) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'tech', created: true, feats })
  const root = render(<CharacterSheet key={model + feats.length} />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  const panel = root.querySelector('.tech-weapons')
  click(panel.querySelector('summary'))
  const field = name => panel.querySelector('[name="' + name + '"]')
  const change = (name, value) => changeValue(field(name), value)
  const toggle = name => click(field(name))
  const roll = () => panel.querySelector('fieldset button:not(.inline-roll)')
  change('model', model)
  change('designation', 'Echo')
  toggle('approved')
  if (model !== 'battery') toggle('hit')
  vi.spyOn(Math, 'random').mockReturnValue(.5)
  return { panel, field, change, toggle, roll }
}

test('Tech weapons · battery checks compatibility and resets approval without changing stock', async () => {
  const { panel, change, toggle, field } = await open('battery')
  const before = loadCharacter(localStorage)
  change('capacity', '50')
  change('purchase', '19')
  expect(panel.textContent).not.toContain('Capacity 300')
  toggle('pack')
  expect(panel.textContent).toContain('Capacity 300 · Purchase DC 23')
  change('designation', 'Echo II')
  expect(field('approved').checked).toBe(false)
  expect(panel.textContent).not.toContain('Capacity 300')
  expect(loadCharacter(localStorage)).toEqual(before)
})

test('Tech weapons · cestus requires the qualifying feat and an unarmed hit', async () => {
  const draft = { model: 'cestus', designation: 'Echo', approved: true, hit: true }
  expect(techPlan({}, draft)).toBeUndefined()
  expect(techPlan({ feats: [{ name: 'Combat Martial Arts' }] }, draft).dice).toBe('2d4')
  const { panel, roll, toggle } = await open('cestus', [{ name: 'Brawl' }])
  toggle('hit')
  expect(roll()).toBeNull()
  toggle('hit')
  click(roll())
  expect(panel.textContent).toContain('+6 lethal bludgeoning damage')
  expect(panel.querySelector('fieldset').disabled).toBe(true)
})

test('Tech weapons · render save prevents only Constitution damage', async () => {
  const { panel, change, roll } = await open('render')
  expect(roll()).toBeNull()
  change('save', 'passed')
  expect(panel.textContent).toContain('No Constitution damage')
  expect(roll()).toBeNull()
  change('save', 'failed')
  click(roll())
  expect(panel.textContent).toContain('3 Constitution damage')
})

test('Tech weapons · antitank extension, 20 ft arming, direct hardness and shared burst', async () => {
  const { panel, change, toggle, roll } = await open('antitank')
  expect(panel.textContent).toContain('−4 nonproficiency penalty')
  change('distance', '20')
  expect(roll()).toBeNull()
  toggle('extended')
  change('distance', '19.5')
  expect(panel.textContent).toContain('no explosion')
  expect(roll()).toBeNull()
  change('distance', '20')
  toggle('object')
  change('hardness', '4')
  expect(panel.textContent).toContain('Effective hardness 0')
  change('hardness', '13')
  expect(panel.textContent).toContain('Effective hardness 3')
  click(roll())
  expect(panel.textContent).toContain('40 burst damage · Reflex DC 18 for half (20)')
  expect(techDamage('antitank', 31).half).toBe(15)
  const trained = await open('antitank', [{ name: 'Exotic Firearms Proficiency', option: 'rocket launchers' }])
  expect(trained.panel.textContent).toContain('(rocket launchers) · Recorded')
})

test('Tech weapons · grav glob weight caps and critical outcomes differ', async () => {
  const { panel, change, toggle, field } = await open('grav')
  for (const [i, weight] of [1, 2, 4, 8, 16, 16].entries()) {
    change('rounds', String(i))
    expect(panel.textContent).toContain('Attached weight ' + weight + ' lb')
  }
  expect(field('save')).toBeNull()
  toggle('critical')
  change('save', 'passed')
  expect(panel.textContent).toContain('half movement')
  change('save', 'failed')
  expect(panel.textContent).toContain('Immobilized · −2 attacks and −4 Dexterity')
  toggle('critical')
  expect(panel.textContent).not.toContain('Immobilized')
})
